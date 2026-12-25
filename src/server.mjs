// Local HTTP server: static panel plus a small JSON API. Binds to loopback only.
import { execFileSync, spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { addAgent, createContext, EDITORS, loadSettings, removeAgent, ROOT, setEditor, setReadsShared } from './config.mjs';
import { UserError } from './fsx.mjs';
import * as git from './git.mjs';
import * as golden from './golden.mjs';
import * as ops from './ops.mjs';
import { scan } from './scan.mjs';

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.png': 'image/png',
  '.webmanifest': 'application/manifest+json',
  '.woff2': 'font/woff2',
};

const which = (command) => (process.env.PATH ?? '').split(path.delimiter).some((dir) => dir && fs.existsSync(path.join(dir, command)));

/** MagicDNS name of this machine, so the workspace HTTPS proxy is accepted. */
function tailnetHost() {
  if (process.env.SKILL_MANAGER_TAILNET === 'off') return null;
  try {
    const status = JSON.parse(execFileSync('tailscale', ['status', '--json'], { encoding: 'utf8', timeout: 3000, stdio: ['ignore', 'pipe', 'ignore'] }));
    return status.Self?.DNSName?.replace(/\.$/, '').toLowerCase() || null;
  } catch {
    return null;
  }
}

function openEditor(ctx, { name, enabled }) {
  const skill = scan(ctx).skills.find((s) => s.name === name && s.enabled === (enabled !== false));
  if (!skill) throw new UserError('Skill não encontrada.');
  const dir = skill.path;
  if (!fs.existsSync(dir)) throw new UserError('O diretório da skill não existe (link quebrado?).');
  const editor = pickEditor(ctx);
  if (!editor) throw new UserError('Nenhum editor encontrado no PATH (code, code-insiders, codium ou cursor).');
  spawn(editor, [dir], { detached: true, stdio: 'ignore' })
    .on('error', (error) => console.error('editor:', error.message))
    .unref();
  return { editor, dir };
}

function pickEditor(ctx) {
  const chosen = loadSettings(ctx).editor;
  return chosen && which(chosen) ? chosen : (EDITORS.find(which) ?? null);
}

function readSkill(ctx, name, enabled) {
  const skill = scan(ctx).skills.find((s) => s.name === name && s.enabled === enabled);
  if (!skill) throw new UserError('Skill não encontrada.');
  const file = path.join(skill.path, 'SKILL.md');
  if (!fs.existsSync(file)) return { content: '' };
  return { content: fs.readFileSync(file, 'utf8').slice(0, 200_000) };
}

const ACTIONS = {
  disable: (ctx, b) => ops.disable(ctx, b.name),
  enable: (ctx, b) => ops.enable(ctx, b.name),
  remove: (ctx, b) => ops.remove(ctx, b.name, { disabled: b.enabled === false }),
  restore: (ctx, b) => ops.restore(ctx, b.id),
  link: (ctx, b) => ops.link(ctx, b.name, b.agent, { replace: b.replace === true }),
  unlink: (ctx, b) => ops.unlink(ctx, b.name, b.agent),
  linkMissing: (ctx, b) => ({ count: ops.linkMissing(ctx, b.agent) }),
  adopt: (ctx, b) => ops.adopt(ctx, b.name, b.agent),
  goldenPlan: (ctx, b) => golden.plan(ctx, b.agent),
  goldenApply: (ctx, b) => golden.apply(ctx, b.agent),
  addAgent: (ctx, b) => addAgent(ctx, b),
  removeAgent: (ctx, b) => removeAgent(ctx, b.agent),
  setEditor: (ctx, b) => setEditor(ctx, b.editor),
  setReadsShared: (ctx, b) => setReadsShared(ctx, b.agent, b.value),
  open: openEditor,
  gitInspect: (ctx, b, options) => git.inspect(ctx, b.url, options),
  gitInstall: (ctx, b) => git.install(ctx, b.token, b.paths, b.agents),
};

export function createServer(ctx, { tailnet = tailnetHost(), allowFile = false } = {}) {
  const server = http.createServer(async (req, res) => {
    const send = (status, body, type = 'application/json') => {
      res.writeHead(status, {
        'content-type': type,
        'cache-control': 'no-store',
        'x-content-type-options': 'nosniff',
        'referrer-policy': 'no-referrer',
        'content-security-policy': "default-src 'self'; frame-ancestors 'none'; base-uri 'none'",
      });
      res.end(type === 'application/json' ? JSON.stringify(body) : body);
    };
    try {
      const { port } = server.address();
      const local = [`127.0.0.1:${port}`, `localhost:${port}`];
      const remote = tailnet ? [tailnet, `${tailnet}:${port}`] : [];
      const host = String(req.headers.host ?? '').toLowerCase();
      // Exact Host match blocks DNS rebinding.
      if (![...local, ...remote].includes(host)) return send(403, { error: 'Host não permitido.' });
      const url = new URL(req.url, 'http://local');

      if (req.method === 'GET') {
        if (url.pathname === '/api/state') {
          return send(200, { ...scan(ctx), editor: pickEditor(ctx), editors: EDITORS.filter(which), home: ctx.home });
        }
        if (url.pathname === '/api/skill') {
          return send(200, readSkill(ctx, url.searchParams.get('name'), url.searchParams.get('enabled') !== 'false'));
        }
        const name = url.pathname === '/' ? 'index.html' : url.pathname.slice(1);
        const file = path.join(ROOT, 'public', name);
        if (!/^[\w.-]+$/.test(name) || !TYPES[path.extname(name)] || !fs.existsSync(file)) return send(404, { error: 'Não encontrado.' });
        return send(200, fs.readFileSync(file), TYPES[path.extname(name)]);
      }

      if (req.method !== 'POST' || url.pathname !== '/api/action') return send(405, { error: 'Método não suportado.' });
      const origins = [...local.map((h) => `http://${h}`), ...remote.map((h) => `https://${h}`)];
      // A custom header forces a CORS preflight, which this server never approves.
      if (req.headers['x-skill-manager'] !== '1' || (req.headers.origin && !origins.includes(req.headers.origin))) {
        return send(403, { error: 'Origem não permitida.' });
      }
      let raw = '';
      for await (const chunk of req) {
        raw += chunk;
        if (raw.length > 100_000) return send(413, { error: 'Corpo grande demais.' });
      }
      let body;
      try {
        body = JSON.parse(raw);
      } catch {
        return send(400, { error: 'JSON inválido.' });
      }
      if (!Object.hasOwn(ACTIONS, body?.action)) return send(400, { error: 'Ação desconhecida.' });
      const result = await ACTIONS[body.action](ctx, body, { allowFile });
      return send(200, result ?? { ok: true });
    } catch (error) {
      if (error instanceof UserError) return send(409, { error: error.message });
      console.error(error);
      return send(500, { error: `Falha inesperada: ${error.message}` });
    }
  });
  return server;
}

if (import.meta.url === pathToFileURL(process.argv[1] ?? '').href) {
  const ctx = createContext();
  const port = Number(process.env.WEB_PORT ?? 30040);
  createServer(ctx).listen(port, '127.0.0.1', () => console.log(`Skill Manager em http://127.0.0.1:${port}`));
}

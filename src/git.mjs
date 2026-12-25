// Add skills from a Git repository: clone into data/tmp, let the user pick, copy into golden.
import { execFile } from 'node:child_process';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { readJson, writeJson } from './config.mjs';
import { lstat, UserError } from './fsx.mjs';
import { link } from './ops.mjs';
import { describe, locations, NAME } from './scan.mjs';

const sessions = new Map();

/** Accepts https, ssh, scp-like, `owner/repo` shorthand and GitHub /tree/<ref>/<path> URLs. */
export function parseSource(input, { allowFile = false } = {}) {
  const text = String(input ?? '').trim();
  if (!text || text.startsWith('-') || /\s/.test(text)) throw new UserError('Informe a URL do repositório.');
  const tree = /^https:\/\/github\.com\/([\w.-]+)\/([\w.-]+)\/tree\/([\w.-]+)(?:\/(.+?))?\/?$/.exec(text);
  if (tree) {
    return { url: `https://github.com/${tree[1]}/${tree[2]}.git`, ref: tree[3], subdir: tree[4] ?? '' };
  }
  if (/^[\w-]+\/[\w.-]+$/.test(text)) return { url: `https://github.com/${text}.git`, ref: null, subdir: '' };
  const ok = /^(https:\/\/|ssh:\/\/)[^\s]+$/.test(text) || /^[\w.-]+@[\w.-]+:[^\s]+$/.test(text) || (allowFile && text.startsWith('file://'));
  if (!ok) throw new UserError('Use uma URL https://, ssh://, git@host:repo ou owner/repo.');
  if (/^https:\/\/[^/]*@/.test(text)) throw new UserError('Não inclua credenciais na URL; use SSH ou o credential helper.');
  return { url: text, ref: null, subdir: '' };
}

function git(args, options = {}) {
  return new Promise((resolve, reject) => {
    execFile(
      'git',
      args,
      {
        timeout: 90_000,
        env: { ...process.env, GIT_TERMINAL_PROMPT: '0', GIT_ALLOW_PROTOCOL: 'https:ssh:file', GIT_SSH_COMMAND: 'ssh -o BatchMode=yes' },
        ...options,
      },
      (error, stdout, stderr) => (error ? reject(new UserError(`git falhou: ${stderr.trim().split('\n').pop() || error.message}`)) : resolve(stdout.trim())),
    );
  });
}

function findSkills(root, dir = root, depth = 0, out = []) {
  if (fs.existsSync(path.join(dir, 'SKILL.md'))) {
    out.push(dir);
    return out;
  }
  if (depth >= 5) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory() && !['.git', 'node_modules'].includes(entry.name)) findSkills(root, path.join(dir, entry.name), depth + 1, out);
  }
  return out;
}

/** List files, refusing symlinks: a cloned skill must not point anywhere else on disk. */
function inventory(dir, rel = '', out = { files: [], symlinks: [] }) {
  for (const entry of fs.readdirSync(path.join(dir, rel), { withFileTypes: true })) {
    if (entry.name === '.git') continue;
    const name = path.join(rel, entry.name);
    if (entry.isSymbolicLink()) out.symlinks.push(name);
    else if (entry.isDirectory()) inventory(dir, name, out);
    else out.files.push(name);
  }
  return out;
}

export function discard(token) {
  const session = sessions.get(token);
  if (session) fs.rmSync(session.dir, { recursive: true, force: true });
  sessions.delete(token);
}

export async function inspect(ctx, input, options) {
  const source = parseSource(input, options);
  for (const token of [...sessions.keys()]) discard(token);
  fs.rmSync(path.join(ctx.data, 'tmp'), { recursive: true, force: true });
  const token = crypto.randomBytes(12).toString('hex');
  const dir = path.join(ctx.data, 'tmp', token);
  fs.mkdirSync(dir, { recursive: true });
  try {
    await git(['clone', '--depth', '1', ...(source.ref ? ['--branch', source.ref] : []), '--', source.url, dir]);
    const commit = await git(['-C', dir, 'rev-parse', 'HEAD']);
    const base = path.resolve(dir, source.subdir);
    if (base !== dir && !base.startsWith(dir + path.sep)) throw new UserError('Subdiretório inválido.');
    if (!fs.existsSync(base) || fs.realpathSync(base) !== path.join(fs.realpathSync(dir), path.relative(dir, base))) {
      throw new UserError('Subdiretório inexistente no repositório.');
    }
    const golden = locations(ctx).find((a) => a.golden);
    const disabled = readJson(path.join(ctx.data, 'disabled.json'), {});
    const candidates = findSkills(base).map((found) => {
      const meta = describe(found);
      const fallback = found === dir ? source.url.replace(/\/$/, '').replace(/\.git$/, '').split(/[/:]/).pop() : path.basename(found);
      const name = NAME.test(meta.name ?? '') ? meta.name : fallback;
      const { files, symlinks } = inventory(found);
      let blocked = null;
      if (!NAME.test(name)) blocked = 'nome inválido';
      else if (symlinks.length) blocked = `contém symlink (${symlinks[0]})`;
      else if (lstat(path.join(golden.dir, name))) blocked = 'já instalada';
      else if (Object.hasOwn(disabled, name)) blocked = 'instalada (desativada)';
      return {
        path: path.relative(dir, found) || '.',
        name,
        description: meta.description ?? '',
        files: files.length,
        scripts: files.filter((f) => /\.(sh|py|js|mjs|cjs|ts|rb|pl)$/.test(f)),
        blocked,
      };
    });
    if (!candidates.length) throw new UserError('Nenhum SKILL.md encontrado no repositório.');
    sessions.set(token, { dir, source, commit, candidates });
    return { token, url: source.url, commit, candidates };
  } catch (error) {
    fs.rmSync(dir, { recursive: true, force: true });
    throw error;
  }
}

export function install(ctx, token, paths, agentIds = []) {
  const session = sessions.get(token);
  if (!session) throw new UserError('A prévia expirou; analise o repositório de novo.');
  const chosen = session.candidates.filter((c) => paths?.includes(c.path));
  if (!chosen.length) throw new UserError('Selecione ao menos uma skill.');
  if (chosen.some((c) => c.blocked)) throw new UserError('Há skill bloqueada na seleção.');
  if (new Set(chosen.map((c) => c.name)).size !== chosen.length) throw new UserError('Há duas skills com o mesmo nome na seleção.');
  const golden = locations(ctx).find((a) => a.golden);
  const origins = readJson(path.join(ctx.data, 'origins.json'), {});
  const warnings = [];
  fs.mkdirSync(golden.dir, { recursive: true });
  for (const c of chosen) {
    const to = path.join(golden.dir, c.name);
    if (lstat(to)) throw new UserError(`Já existe: ${to}`);
    const from = path.resolve(session.dir, c.path);
    fs.cpSync(from, to, { recursive: true, filter: (src) => path.basename(src) !== '.git' });
    origins[c.name] = { url: session.source.url, commit: session.commit, path: c.path, installedAt: new Date().toISOString() };
    writeJson(path.join(ctx.data, 'origins.json'), origins);
    for (const id of agentIds) {
      try {
        link(ctx, c.name, id);
      } catch (error) {
        warnings.push(`${c.name} → ${id}: ${error.message}`);
      }
    }
  }
  discard(token);
  return { installed: chosen.map((c) => c.name), warnings };
}

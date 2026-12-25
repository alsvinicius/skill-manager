// Paths, agent catalogue and persisted settings.
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { UserError } from './fsx.mjs';

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');

// The fourth column lists the other directories each agent loads by itself, in
// precedence order. Sources: docs/reference/native-directories.md.
const CATALOGUE = [
  ['agents', 'Agents (.agents)', '.agents/skills', []],
  ['claude', 'Claude Code', '.claude/skills', []],
  ['codex', 'Codex', '.codex/skills', ['agents']],
  ['opencode', 'OpenCode', '.config/opencode/skills', ['agents', 'claude']],
  ['gemini', 'Gemini CLI', '.gemini/skills', ['agents']],
  ['antigravity', 'Antigravity (IDE)', '.gemini/antigravity/skills', ['agents']],
  ['antigravity-config', 'Antigravity (config)', '.gemini/config/skills', ['agents']],
  ['copilot', 'Copilot', '.copilot/skills', ['agents']],
  ['cursor', 'Cursor', '.cursor/skills', ['agents', 'claude', 'codex']],
  // Kiro CLI reads .agents only from 3.7.1 on; off until the user says so.
  ['kiro', 'Kiro', '.kiro/skills', []],
  ['openhands', 'OpenHands', '.openhands/skills', ['agents']],
  ['commandcode', 'Command Code', '.commandcode/skills', ['agents']],
  ['kimi', 'Kimi Code', '.kimi-code/skills', ['agents']],
];

export const EDITORS = ['code', 'code-insiders', 'codium', 'cursor'];

export function createContext({ home, data } = {}) {
  home = path.resolve(home ?? process.env.SKILL_MANAGER_HOME ?? os.homedir());
  data = path.resolve(ROOT, data ?? process.env.SKILL_MANAGER_DATA ?? 'data/local');
  return { home, data };
}

export function readJson(file, fallback) {
  try {
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch (error) {
    if (error.code === 'ENOENT') return fallback;
    throw new UserError(`Arquivo inválido: ${file} (${error.message})`);
  }
}

export function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(`${file}.tmp`, `${JSON.stringify(value, null, 2)}\n`);
  fs.renameSync(`${file}.tmp`, file);
}

export function loadSettings(ctx) {
  const saved = readJson(path.join(ctx.data, 'settings.json'), {});
  return { golden: 'agents', customAgents: [], editor: null, readsShared: {}, ...saved };
}

export function saveSettings(ctx, settings) {
  writeJson(path.join(ctx.data, 'settings.json'), settings);
}

/** Every known skills directory. `detected` means the agent seems to be installed. */
export function listAgents(ctx, settings = loadSettings(ctx)) {
  const catalogue = CATALOGUE.map(([id, name, rel, reads]) => ({ id, name, dir: path.join(ctx.home, rel), reads, custom: false }));
  const custom = settings.customAgents.map((agent) => ({ ...agent, reads: [], custom: true }));
  const reads = (agent) => {
    const shared = settings.readsShared[agent.id];
    if (shared === undefined) return agent.reads;
    const others = agent.reads.filter((id) => id !== 'agents');
    return shared ? ['agents', ...others] : others;
  };
  return [...catalogue, ...custom].map((agent) => ({
    ...agent,
    reads: reads(agent),
    exists: fs.existsSync(agent.dir),
    detected: agent.custom || agent.id === settings.golden || fs.existsSync(path.dirname(agent.dir)),
    golden: agent.id === settings.golden,
  }));
}

export function addAgent(ctx, { name, dir }) {
  const settings = loadSettings(ctx);
  const label = String(name ?? '').trim();
  const full = path.resolve(ctx.home, String(dir ?? '').trim().replace(/^~(?=\/|$)/, ctx.home));
  if (!label) throw new UserError('Informe o nome do agente.');
  if (!full.startsWith(ctx.home + path.sep) || path.basename(full) !== 'skills') {
    throw new UserError('O diretório precisa ficar dentro do HOME e terminar em /skills.');
  }
  const id = label.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const known = listAgents(ctx, settings);
  if (!id || known.some((a) => a.id === id || a.dir === full)) throw new UserError('Agente ou diretório já cadastrado.');
  settings.customAgents.push({ id, name: label, dir: full });
  saveSettings(ctx, settings);
}

export function removeAgent(ctx, id) {
  const settings = loadSettings(ctx);
  if (settings.golden === id) throw new UserError('Este agente é a golden source; troque-a antes.');
  if (!settings.customAgents.some((a) => a.id === id)) throw new UserError('Só agentes adicionados por você podem ser retirados.');
  settings.customAgents = settings.customAgents.filter((a) => a.id !== id);
  saveSettings(ctx, settings);
}

/** Override whether an agent loads .agents by itself (it can depend on its version). */
export function setReadsShared(ctx, id, value) {
  const settings = loadSettings(ctx);
  if (id === 'agents' || !listAgents(ctx, settings).some((a) => a.id === id)) throw new UserError('Agente inválido.');
  if (typeof value !== 'boolean') throw new UserError('Valor inválido.');
  settings.readsShared = { ...settings.readsShared, [id]: value };
  saveSettings(ctx, settings);
}

export function setEditor(ctx, editor) {
  if (!EDITORS.includes(editor)) throw new UserError('Editor não suportado.');
  saveSettings(ctx, { ...loadSettings(ctx), editor });
}

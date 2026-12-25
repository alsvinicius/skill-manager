// Read-only inventory of every skill in every agent directory.
import fs from 'node:fs';
import path from 'node:path';
import { listAgents, loadSettings, readJson } from './config.mjs';
import { hashDir, linkTarget, lstat, realpath, UserError } from './fsx.mjs';

export const NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,99}$/;

export function assertName(name) {
  if (typeof name !== 'string' || !NAME.test(name)) throw new UserError('Nome de skill inválido.');
  return name;
}

export function parseFrontmatter(text) {
  const block = /^---\r?\n([\s\S]*?)\r?\n---/.exec(text)?.[1] ?? '';
  const lines = block.split(/\r?\n/);
  const out = {};
  for (let i = 0; i < lines.length; i++) {
    const match = /^(name|description):\s*(.*)$/.exec(lines[i]);
    if (!match) continue;
    let [, key, value] = match;
    if (/^([>|][+-]?)?$/.test(value)) value = '';
    while (i + 1 < lines.length && /^\s+\S/.test(lines[i + 1])) value += ` ${lines[++i].trim()}`;
    out[key] = value.trim().replace(/^(["'])([\s\S]*)\1$/, '$2');
  }
  return out;
}

export function describe(dir) {
  try {
    return parseFrontmatter(fs.readFileSync(path.join(dir, 'SKILL.md'), 'utf8'));
  } catch {
    return {};
  }
}

const isSkill = (p) => fs.existsSync(path.join(p, 'SKILL.md'));

/** Agents with one representative per physical directory (a whole dir may be a symlink to another). */
export function locations(ctx) {
  const agents = listAgents(ctx);
  const seen = new Map();
  for (const agent of [...agents].sort((a, b) => b.golden - a.golden)) {
    const real = realpath(agent.dir) ?? agent.dir;
    if (seen.has(real)) agent.mirrorOf = seen.get(real);
    else seen.set(real, agent.id);
  }
  return agents;
}

function entryNames(dir) {
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return [];
    throw error;
  }
  return entries
    .filter((e) => !e.name.startsWith('.') && NAME.test(e.name))
    .filter((e) => {
      const full = path.join(dir, e.name);
      // Broken links are listed so they can be repaired or cleared.
      return e.isSymbolicLink() ? isSkill(full) || !fs.existsSync(full) : e.isDirectory() && isSkill(full);
    })
    .map((e) => e.name);
}

/** State of `name` inside one agent directory, relative to the golden entry. */
export function entryState(agentDir, goldenPath, name) {
  const at = path.join(agentDir, name);
  const stat = lstat(at);
  if (!stat) return { state: 'absent', path: at };
  if (stat.isSymbolicLink()) {
    const target = linkTarget(at);
    const real = realpath(at);
    if (!real) return { state: 'broken', path: at, target };
    const linked = goldenPath && real === realpath(goldenPath);
    return { state: linked ? 'linked' : 'foreign', path: at, target };
  }
  const golden = goldenPath && realpath(goldenPath);
  if (!golden) return { state: 'local', path: at };
  // The golden entry is a link to this very directory: it is the content, not a copy of it.
  if (realpath(at) === golden) return { state: 'source', path: at };
  return { state: 'copy', path: at, identical: hashDir(at) === hashDir(golden) };
}

/** Whether two skill entries resolve to the same content. */
export function sameContent(a, b) {
  const [x, y] = [realpath(a), realpath(b)];
  return Boolean(x && y) && (x === y || hashDir(x) === hashDir(y));
}

/** Agents that see `name` without anything in their own directory: they load another one. */
function nativeViews(agents, goldenPath, name) {
  const views = {};
  for (const agent of agents) {
    if (agent.golden || agent.mirrorOf || !agent.detected) continue;
    for (const id of agent.reads) {
      const entry = path.join(agents.find((a) => a.id === id).dir, name);
      if (!isSkill(entry)) continue;
      views[agent.id] = { from: id, differs: Boolean(realpath(goldenPath)) && !sameContent(entry, goldenPath) };
      break;
    }
  }
  return views;
}

function stashed(ctx, record) {
  const entry = record.entries.find((e) => e.type === 'dir' && e.at === record.path) ?? (record.kind === 'external' ? null : record.entries.find((e) => e.type === 'dir'));
  return entry ? path.join(ctx.data, record.folder, entry.stored) : null;
}

export function scan(ctx) {
  const settings = loadSettings(ctx);
  const agents = locations(ctx);
  const golden = agents.find((a) => a.golden);
  if (!golden) throw new UserError(`Golden source desconhecida: ${settings.golden}`);
  const active = agents.filter((a) => !a.mirrorOf && a.exists);
  const origins = readJson(path.join(ctx.data, 'origins.json'), {});
  const lock = readJson(path.join(ctx.home, '.agents/.skill-lock.json'), {}).skills ?? {};
  const disabled = readJson(path.join(ctx.data, 'disabled.json'), {});

  const names = new Set(active.flatMap((a) => entryNames(a.dir)));
  const skills = [...names].map((name) => {
    const goldenPath = path.join(golden.dir, name);
    const stat = lstat(goldenPath);
    const inGolden = Boolean(stat);
    const links = {};
    for (const agent of active) {
      if (agent.golden) continue;
      const state = entryState(agent.dir, inGolden ? goldenPath : null, name);
      if (state.state !== 'absent') links[agent.id] = state;
    }
    const source = inGolden ? goldenPath : Object.values(links).find((l) => l.state !== 'broken')?.path;
    const meta = source ? describe(source) : {};
    const broken = inGolden && !realpath(goldenPath);
    return {
      name,
      enabled: true,
      description: meta.description ?? '',
      kind: !inGolden ? 'orphan' : broken ? 'broken' : stat.isSymbolicLink() ? 'external' : 'dir',
      path: source ? (realpath(source) ?? source) : goldenPath,
      origin: origins[name]?.url ?? lock[name]?.sourceUrl ?? null,
      links,
      seen: nativeViews(agents, goldenPath, name),
    };
  });

  for (const [name, record] of Object.entries(disabled)) {
    skills.push({
      name,
      enabled: false,
      description: record.description ?? '',
      kind: record.kind,
      // The content of a disabled skill lives in the stash, not at its old location.
      path: stashed(ctx, record) ?? record.path,
      origin: origins[name]?.url ?? lock[name]?.sourceUrl ?? null,
      links: {},
      seen: {},
    });
  }
  skills.sort((a, b) => a.name.localeCompare(b.name) || b.enabled - a.enabled);

  const trash = Object.entries(readJson(path.join(ctx.data, 'trash.json'), {}))
    .map(([id, r]) => ({ id, name: r.name, removedAt: r.at, kind: r.kind }))
    .sort((a, b) => b.removedAt.localeCompare(a.removedAt));

  return { golden: golden.id, agents, skills, trash };
}

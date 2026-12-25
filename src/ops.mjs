// Mutations. Nothing here deletes skill content: it is moved to data/{disabled,trash}.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { readJson, writeJson } from './config.mjs';
import { linkTarget, lstat, realpath, relativeLink, transaction, UserError } from './fsx.mjs';
import { assertName, describe, entryState, locations, sameContent } from './scan.mjs';

const stamp = () => `${new Date().toISOString().replace(/[:.]/g, '-')}-${crypto.randomBytes(3).toString('hex')}`;
const file = (ctx, name) => path.join(ctx.data, name);

function places(ctx) {
  const all = locations(ctx);
  const golden = all.find((a) => a.golden);
  return { all, golden, active: all.filter((a) => !a.mirrorOf) };
}

function agentOf(ctx, id) {
  const { all, golden } = places(ctx);
  const agent = all.find((a) => a.id === id);
  if (!agent) throw new UserError('Agente desconhecido.');
  if (agent.golden || agent.mirrorOf === golden.id) {
    throw new UserError(`${agent.name} usa o mesmo diretório da golden source; não há link a gerenciar.`);
  }
  if (agent.mirrorOf) throw new UserError(`${agent.name} compartilha o diretório de ${agent.mirrorOf}; gerencie por lá.`);
  return { agent, golden };
}

/** Move every entry called `name`, in every agent directory, into a stash folder. */
function stash(ctx, journal, name, folder) {
  const { golden, active } = places(ctx);
  const goldenPath = path.join(golden.dir, name);
  const real = realpath(goldenPath);
  const found = active.map((a) => ({ a, at: path.join(a.dir, name) })).filter((e) => lstat(e.at));
  if (!found.length) throw new UserError(`Skill não encontrada: ${name}`);
  const main = found.find((e) => e.a.golden) ?? found[0];
  const stat = lstat(main.at);
  const record = {
    name,
    at: new Date().toISOString(),
    folder: path.relative(ctx.data, folder),
    kind: main.a.golden ? (stat.isSymbolicLink() ? 'external' : 'dir') : 'orphan',
    path: stat.isSymbolicLink() ? (real ?? linkTarget(main.at)) : main.at,
    description: describe(main.at).description ?? '',
    entries: [],
  };
  // Links first, so relative targets are still readable while being recorded.
  found.sort((x, y) => lstat(y.at).isSymbolicLink() - lstat(x.at).isSymbolicLink());
  for (const { a, at } of found) {
    if (lstat(at).isSymbolicLink()) {
      record.entries.push({ at, agent: a.id, type: 'link', text: fs.readlinkSync(at) });
      journal.unlink(at);
    } else {
      record.entries.push({ at, agent: a.id, type: 'dir', stored: a.id });
      journal.move(at, path.join(folder, a.id));
    }
  }
  return record;
}

/** Put a stash back exactly where it came from. */
function unstash(ctx, journal, record) {
  const busy = record.entries.filter((e) => lstat(e.at));
  if (busy.length) throw new UserError(`Já existe uma entrada em ${busy.map((e) => e.at).join(', ')}.`);
  for (const e of record.entries.filter((x) => x.type === 'dir')) {
    journal.move(path.join(ctx.data, record.folder, e.stored), e.at);
  }
  for (const e of record.entries.filter((x) => x.type === 'link')) journal.link(e.text, e.at);
}

export function disable(ctx, name) {
  assertName(name);
  const records = readJson(file(ctx, 'disabled.json'), {});
  if (records[name]) throw new UserError('Já existe uma skill desativada com este nome.');
  transaction((journal) => {
    records[name] = stash(ctx, journal, name, path.join(ctx.data, 'disabled', `${name}-${stamp()}`));
    writeJson(file(ctx, 'disabled.json'), records);
  });
}

export function enable(ctx, name) {
  assertName(name);
  const records = readJson(file(ctx, 'disabled.json'), {});
  if (!Object.hasOwn(records, name)) throw new UserError('Skill não está desativada.');
  const record = records[name];
  transaction((journal) => {
    unstash(ctx, journal, record);
    delete records[name];
    writeJson(file(ctx, 'disabled.json'), records);
  });
}

/** Move an active or disabled skill to the trash. */
export function remove(ctx, name, { disabled = false } = {}) {
  assertName(name);
  const trash = readJson(file(ctx, 'trash.json'), {});
  const id = `${name}-${stamp()}`;
  if (disabled) {
    const records = readJson(file(ctx, 'disabled.json'), {});
    if (!Object.hasOwn(records, name)) throw new UserError('Skill não está desativada.');
    trash[id] = { ...records[name], at: new Date().toISOString() };
    delete records[name];
    writeJson(file(ctx, 'trash.json'), trash);
    writeJson(file(ctx, 'disabled.json'), records);
    return;
  }
  transaction((journal) => {
    trash[id] = stash(ctx, journal, name, path.join(ctx.data, 'trash', id));
    writeJson(file(ctx, 'trash.json'), trash);
  });
}

export function restore(ctx, id) {
  const trash = readJson(file(ctx, 'trash.json'), {});
  if (!Object.hasOwn(trash, id)) throw new UserError('Item não está na lixeira.');
  if (Object.hasOwn(readJson(file(ctx, 'disabled.json'), {}), trash[id].name)) {
    throw new UserError('Há uma skill desativada com este nome.');
  }
  transaction((journal) => {
    unstash(ctx, journal, trash[id]);
    delete trash[id];
    writeJson(file(ctx, 'trash.json'), trash);
  });
}

/** Move one agent's own entry to the trash before replacing it with a link. */
function discard(ctx, journal, name, agent, at) {
  const id = `${name}-${stamp()}`;
  const folder = path.join(ctx.data, 'trash', id);
  journal.move(at, path.join(folder, agent.id));
  return [
    id,
    {
      name,
      at: new Date().toISOString(),
      folder: path.relative(ctx.data, folder),
      kind: `cópia de ${agent.id}`,
      entries: [{ at, agent: agent.id, type: 'dir', stored: agent.id }],
    },
  ];
}

export function link(ctx, name, agentId, { replace = false } = {}) {
  assertName(name);
  const { agent, golden } = agentOf(ctx, agentId);
  const goldenPath = path.join(golden.dir, name);
  if (!realpath(goldenPath)) throw new UserError('A skill não existe na golden source.');
  const current = entryState(agent.dir, goldenPath, name);
  if (current.state === 'linked') return;
  if (current.state === 'source') throw new UserError(`O conteúdo real desta skill está em ${agent.name}; não há o que substituir.`);
  fs.mkdirSync(agent.dir, { recursive: true });
  if (['copy', 'foreign'].includes(current.state) && !(current.state === 'copy' && current.identical) && !replace) {
    throw new UserError(`${agent.name} tem outra versão desta skill. Confirme a substituição.`);
  }
  transaction((journal) => {
    let discarded = null;
    if (current.state === 'copy') discarded = discard(ctx, journal, name, agent, current.path);
    else if (current.state !== 'absent') journal.unlink(current.path);
    journal.link(relativeLink(current.path, goldenPath), current.path);
    if (discarded) {
      const [id, record] = discarded;
      writeJson(file(ctx, 'trash.json'), { ...readJson(file(ctx, 'trash.json'), {}), [id]: record });
    }
  });
}

export function unlink(ctx, name, agentId) {
  assertName(name);
  const { agent } = agentOf(ctx, agentId);
  const at = path.join(agent.dir, name);
  if (!lstat(at)?.isSymbolicLink()) throw new UserError('Não há symlink aqui (cópias reais nunca são apagadas).');
  transaction((journal) => journal.unlink(at));
}

/** Link every golden skill the agent does not see yet. Existing entries are left alone. */
export function linkMissing(ctx, agentId) {
  const { agent, golden } = agentOf(ctx, agentId);
  const agents = locations(ctx);
  const names = fs.existsSync(golden.dir) ? fs.readdirSync(golden.dir) : [];
  let count = 0;
  for (const name of names) {
    if (name.startsWith('.') || !fs.existsSync(path.join(golden.dir, name, 'SKILL.md'))) continue;
    if (lstat(path.join(agent.dir, name))) continue;
    // An agent that already loads this content from another directory needs no link.
    const native = agent.reads.some((id) => sameContent(path.join(agents.find((a) => a.id === id).dir, name), path.join(golden.dir, name)));
    if (native) continue;
    link(ctx, name, agentId);
    count++;
  }
  return count;
}

/** Bring a skill that only exists in an agent directory into the golden source. */
export function adopt(ctx, name, agentId) {
  assertName(name);
  const { agent, golden } = agentOf(ctx, agentId);
  const from = path.join(agent.dir, name);
  const to = path.join(golden.dir, name);
  if (lstat(to)) throw new UserError('A golden source já tem uma skill com este nome.');
  if (!realpath(from)) throw new UserError('Origem inexistente ou link quebrado.');
  transaction((journal) => {
    if (lstat(from).isSymbolicLink()) {
      journal.link(linkTarget(from), to);
      journal.unlink(from);
    } else journal.move(from, to);
    journal.link(relativeLink(from, to), from);
  });
}

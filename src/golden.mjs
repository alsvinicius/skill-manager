// Change which directory holds the real skills. `plan` is read-only; `apply` is transactional.
import fs from 'node:fs';
import path from 'node:path';
import { loadSettings, readJson, saveSettings, writeJson } from './config.mjs';
import { hashDir, linkTarget, lstat, realpath, relativeLink, transaction, UserError } from './fsx.mjs';
import { locations, NAME } from './scan.mjs';

function analyse(ctx, targetId) {
  const all = locations(ctx);
  const from = all.find((a) => a.golden);
  const to = all.find((a) => a.id === targetId);
  if (!to) throw new UserError('Agente desconhecido.');
  if (to.golden) throw new UserError('Este diretório já é a golden source.');
  if ((realpath(to.dir) ?? to.dir) === (realpath(from.dir) ?? from.dir)) {
    throw new UserError('Os dois agentes usam o mesmo diretório físico.');
  }
  const actions = [];
  const conflicts = [];
  const names = fs.existsSync(from.dir) ? fs.readdirSync(from.dir).filter((n) => NAME.test(n)) : [];
  for (const name of names) {
    const old = path.join(from.dir, name);
    const next = path.join(to.dir, name);
    const real = realpath(old);
    if (!real || !fs.existsSync(path.join(old, 'SKILL.md'))) continue;
    const oldStat = lstat(old);
    const nextStat = lstat(next);
    const external = oldStat.isSymbolicLink();
    if (external && realpath(next) === real && !nextStat.isSymbolicLink()) {
      actions.push({ name, type: 'relink', old, next }); // already lives in the target
    } else if (!nextStat || (nextStat.isSymbolicLink() && realpath(next) === real)) {
      actions.push({ name, type: external ? 'external' : 'move', old, next });
    } else if (!nextStat.isSymbolicLink() && hashDir(next) === hashDir(real)) {
      actions.push({ name, type: 'dedupe', old, next });
    } else {
      conflicts.push({ name, reason: `${to.name} tem uma versão diferente em ${next}` });
    }
  }
  const disabled = readJson(path.join(ctx.data, 'disabled.json'), {});
  for (const record of Object.values(disabled)) {
    const dirs = record.entries.filter((e) => e.type === 'dir' && [from.id, to.id].includes(e.agent));
    if (dirs.length > 1) conflicts.push({ name: record.name, reason: 'desativada com cópias nos dois diretórios; reative e resolva antes' });
  }
  return { all, from, to, actions, conflicts, disabled };
}

export function plan(ctx, targetId) {
  const { from, to, actions, conflicts } = analyse(ctx, targetId);
  return {
    from: from.id,
    to: to.id,
    conflicts,
    actions: actions.map(({ name, type }) => ({ name, type })),
  };
}

/** Disabled skills must come back into the new golden source. */
function remapDisabled(records, from, to) {
  for (const record of Object.values(records)) {
    const main = record.entries.find((e) => e.agent === from.id);
    if (!main) continue;
    const old = main.at;
    const next = path.join(to.dir, record.name);
    const other = record.entries.find((e) => e.agent === to.id);
    // The entry holding the content (or external target) moves to the new golden directory.
    const content = other?.type === 'dir' ? other : main;
    const external = content.type === 'link' ? path.resolve(path.dirname(content.at), content.text) : null;
    const rest = record.entries.filter((e) => e !== main && e !== other);
    for (const e of rest) {
      if (e.type === 'link' && path.resolve(path.dirname(e.at), e.text) === old) e.text = path.relative(path.dirname(e.at), next);
    }
    record.entries = [
      content.type === 'dir'
        ? { ...content, at: next, agent: to.id }
        : { at: next, agent: to.id, type: 'link', text: external },
      { at: old, agent: from.id, type: 'link', text: path.relative(path.dirname(old), next) },
      ...rest,
    ];
    if (record.kind === 'dir') record.path = next;
  }
  return records;
}

export function apply(ctx, targetId) {
  const { all, from, to, actions, conflicts, disabled } = analyse(ctx, targetId);
  if (conflicts.length) throw new UserError(`${conflicts.length} conflito(s) impedem a troca. Resolva-os primeiro.`);
  const backup = path.join(ctx.data, 'trash', `golden-${new Date().toISOString().replace(/[:.]/g, '-')}`);
  const trash = readJson(path.join(ctx.data, 'trash.json'), {});
  const others = all.filter((a) => !a.mirrorOf && a.id !== from.id && a.id !== to.id);

  transaction((journal) => {
    fs.mkdirSync(to.dir, { recursive: true });
    for (const { name, type, old, next } of actions) {
      // Links in other agents that point straight at the old location must follow the content.
      const followers = others
        .map((a) => path.join(a.dir, name))
        .filter((at) => lstat(at)?.isSymbolicLink() && linkTarget(at) === path.join(realpath(from.dir), name));

      if (type === 'move') {
        if (lstat(next)) journal.unlink(next);
        journal.move(old, next);
      } else if (type === 'external') {
        const target = linkTarget(old);
        if (lstat(next)) journal.unlink(next);
        journal.link(target, next);
        journal.unlink(old);
      } else if (type === 'relink') {
        journal.unlink(old);
      } else {
        const id = `${path.basename(backup)}-${name}`;
        const stored = path.join(ctx.data, 'trash', id, from.id);
        if (lstat(old).isSymbolicLink()) journal.unlink(old);
        else {
          journal.move(old, stored);
          trash[id] = {
            name,
            at: new Date().toISOString(),
            folder: path.join('trash', id),
            kind: `duplicata de ${from.id}`,
            entries: [{ at: old, agent: from.id, type: 'dir', stored: from.id }],
          };
        }
      }
      journal.link(relativeLink(old, next), old);
      for (const at of followers) {
        journal.unlink(at);
        journal.link(relativeLink(at, next), at);
      }
    }
    writeJson(path.join(ctx.data, 'trash.json'), trash);
    writeJson(path.join(ctx.data, 'disabled.json'), remapDisabled(disabled, from, to));
    saveSettings(ctx, { ...loadSettings(ctx), golden: to.id });
  });
  return { moved: actions.length };
}

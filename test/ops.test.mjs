import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { addAgent, createContext, setReadsShared } from '../src/config.mjs';
import * as git from '../src/git.mjs';
import * as golden from '../src/golden.mjs';
import * as ops from '../src/ops.mjs';
import { parseFrontmatter, scan } from '../src/scan.mjs';

function skill(dir, body = 'x') {
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'SKILL.md'), `---\nname: ${path.basename(dir)}\ndescription: ${body}\n---\n${body}\n`);
}

/** HOME with: a real skill linked into Claude, and an external one (symlinked repo). */
function world(t) {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'sm-'));
  t.after(() => fs.rmSync(home, { recursive: true, force: true }));
  const at = (...p) => path.join(home, ...p);
  skill(at('.agents/skills/alpha'), 'alpha');
  skill(at('repo/beta'), 'beta');
  fs.symlinkSync(at('repo/beta'), at('.agents/skills/beta'));
  fs.mkdirSync(at('.claude/skills'), { recursive: true });
  fs.symlinkSync('../../.agents/skills/alpha', at('.claude/skills/alpha'));
  const ctx = createContext({ home, data: at('data') });
  return { home, at, ctx };
}

const get = (ctx, name, enabled = true) => scan(ctx).skills.find((s) => s.name === name && s.enabled === enabled);

test('frontmatter folded description', () => {
  assert.equal(parseFrontmatter('---\nname: a\ndescription: >-\n  one\n  two\n---\n').description, 'one two');
});

test('scan classifies links, external and copies', (t) => {
  const { at, ctx } = world(t);
  skill(at('.gemini/skills/alpha'), 'changed');
  const alpha = get(ctx, 'alpha');
  assert.equal(alpha.links.claude.state, 'linked');
  assert.equal(alpha.links.gemini.state, 'copy');
  assert.equal(alpha.links.gemini.identical, false);
  assert.equal(get(ctx, 'beta').kind, 'external');
});

test('disable hides from every agent and enable restores exactly', (t) => {
  const { at, ctx } = world(t);
  skill(at('.gemini/skills/alpha'), 'changed');
  ops.disable(ctx, 'alpha');
  for (const dir of ['.agents', '.claude', '.gemini']) assert.ok(!fs.existsSync(at(dir, 'skills/alpha')));
  assert.equal(get(ctx, 'alpha', false).enabled, false);
  assert.ok(fs.existsSync(path.join(get(ctx, 'alpha', false).path, 'SKILL.md')));
  ops.enable(ctx, 'alpha');
  assert.equal(fs.readlinkSync(at('.claude/skills/alpha')), '../../.agents/skills/alpha');
  assert.match(fs.readFileSync(at('.gemini/skills/alpha/SKILL.md'), 'utf8'), /changed/);
});

test('remove of external skill never touches the repository, and restores', (t) => {
  const { at, ctx } = world(t);
  ops.remove(ctx, 'beta');
  assert.ok(fs.existsSync(at('repo/beta/SKILL.md')));
  assert.ok(!fs.existsSync(at('.agents/skills/beta')));
  ops.restore(ctx, scan(ctx).trash[0].id);
  assert.equal(fs.readlinkSync(at('.agents/skills/beta')), at('repo/beta'));
});

test('enable refuses to overwrite and keeps the stash', (t) => {
  const { at, ctx } = world(t);
  ops.disable(ctx, 'alpha');
  skill(at('.claude/skills/alpha'), 'new');
  assert.throws(() => ops.enable(ctx, 'alpha'), /Já existe/);
  assert.ok(!fs.existsSync(at('.agents/skills/alpha')));
  assert.equal(get(ctx, 'alpha', false).name, 'alpha');
});

test('link, unlink, replace and adopt', (t) => {
  const { at, ctx } = world(t);
  ops.link(ctx, 'beta', 'claude');
  assert.equal(get(ctx, 'beta').links.claude.state, 'linked');
  ops.unlink(ctx, 'beta', 'claude');
  skill(at('.claude/skills/beta'), 'different');
  assert.throws(() => ops.link(ctx, 'beta', 'claude'), /outra versão/);
  assert.throws(() => ops.unlink(ctx, 'beta', 'claude'), /symlink/);
  ops.link(ctx, 'beta', 'claude', { replace: true });
  assert.equal(get(ctx, 'beta').links.claude.state, 'linked');
  assert.equal(scan(ctx).trash.length, 1);
  skill(at('.claude/skills/gamma'));
  ops.adopt(ctx, 'gamma', 'claude');
  assert.equal(get(ctx, 'gamma').links.claude.state, 'linked');
  assert.throws(() => ops.disable(ctx, '../alpha'), /inválido/);
});

test('switching golden source moves content and keeps every agent working', (t) => {
  const { at, ctx } = world(t);
  fs.mkdirSync(at('.gemini/skills'), { recursive: true });
  ops.link(ctx, 'alpha', 'gemini');
  ops.disable(ctx, 'beta');
  assert.equal(golden.plan(ctx, 'claude').conflicts.length, 0);
  golden.apply(ctx, 'claude');
  assert.ok(fs.lstatSync(at('.claude/skills/alpha')).isDirectory());
  assert.ok(fs.lstatSync(at('.agents/skills/alpha')).isSymbolicLink());
  assert.equal(get(ctx, 'alpha').links.gemini.state, 'linked');
  assert.equal(get(ctx, 'alpha').links.agents.state, 'linked');
  ops.enable(ctx, 'beta');
  assert.equal(fs.readlinkSync(at('.claude/skills/beta')), at('repo/beta'));
  assert.equal(get(ctx, 'beta').links.agents.state, 'linked');
  // And back again.
  golden.apply(ctx, 'agents');
  assert.ok(fs.lstatSync(at('.agents/skills/alpha')).isDirectory());
  assert.equal(get(ctx, 'alpha').links.claude.state, 'linked');
  assert.equal(get(ctx, 'beta').links.claude.state, 'linked');
});

test('golden switch is blocked by a divergent copy and changes nothing', (t) => {
  const { at, ctx } = world(t);
  skill(at('.gemini/skills/alpha'), 'changed');
  assert.equal(golden.plan(ctx, 'gemini').conflicts.length, 1);
  assert.throws(() => golden.apply(ctx, 'gemini'), /conflito/);
  assert.ok(fs.lstatSync(at('.agents/skills/alpha')).isDirectory());
});

test('a skills directory that is itself a symlink is never treated as a second copy', (t) => {
  const { at, ctx } = world(t);
  fs.mkdirSync(at('.cursor'));
  fs.symlinkSync(at('.agents/skills'), at('.cursor/skills'));
  assert.ok(!get(ctx, 'alpha').links.cursor);
  assert.throws(() => ops.unlink(ctx, 'alpha', 'cursor'), /golden/);
  ops.disable(ctx, 'alpha');
  ops.enable(ctx, 'alpha');
  assert.ok(fs.existsSync(at('.cursor/skills/alpha/SKILL.md')));
});

test('custom agent directory is restricted to HOME/**/skills', (t) => {
  const { ctx } = world(t);
  assert.throws(() => addAgent(ctx, { name: 'x', dir: '/etc/skills' }), /HOME/);
  assert.throws(() => addAgent(ctx, { name: 'x', dir: '~/Documents' }), /skills/);
  addAgent(ctx, { name: 'Meu Agente', dir: '~/.meu/skills' });
  ops.link(ctx, 'alpha', 'meu-agente');
  assert.equal(get(ctx, 'alpha').links['meu-agente'].state, 'linked');
});

test('source parsing rejects dangerous input', () => {
  for (const bad of ['--upload-pack=x', 'ext::sh -c id', 'file:///tmp/x', 'https://user:pw@host/r', 'http://host/r']) {
    assert.throws(() => git.parseSource(bad), undefined, bad);
  }
  assert.equal(git.parseSource('owner/repo').url, 'https://github.com/owner/repo.git');
  assert.deepEqual(git.parseSource('https://github.com/o/r/tree/main/skills/a'), { url: 'https://github.com/o/r.git', ref: 'main', subdir: 'skills/a' });
});

test('install from a git repository', async (t) => {
  const { at, ctx } = world(t);
  const repo = at('src-repo');
  skill(path.join(repo, 'skills/delta'), 'delta');
  skill(path.join(repo, 'skills/evil'), 'evil');
  fs.symlinkSync('/etc/passwd', path.join(repo, 'skills/evil/leak'));
  const run = (...args) => execFileSync('git', ['-C', repo, ...args], { stdio: 'ignore' });
  run('init', '-q');
  run('add', '-A');
  run('-c', 'user.name=t', '-c', 'user.email=t@example.invalid', 'commit', '-qm', 'i');
  const found = await git.inspect(ctx, `file://${repo}`, { allowFile: true });
  assert.match(found.candidates.find((c) => c.name === 'evil').blocked, /symlink/);
  const delta = found.candidates.find((c) => c.name === 'delta');
  const result = git.install(ctx, found.token, [delta.path], ['claude']);
  assert.deepEqual(result, { installed: ['delta'], warnings: [] });
  assert.equal(get(ctx, 'delta').links.claude.state, 'linked');
  assert.equal(get(ctx, 'delta').origin, `file://${repo}`);
});

test('a directory that the golden entry points to is the source, never a replaceable copy', (t) => {
  const { at, ctx } = world(t);
  skill(at('.claude/skills/omega'), 'omega');
  fs.symlinkSync(at('.claude/skills/omega'), at('.agents/skills/omega'));
  assert.equal(get(ctx, 'omega').links.claude.state, 'source');
  assert.throws(() => ops.link(ctx, 'omega', 'claude', { replace: true }), /conteúdo real/);
  assert.equal(ops.linkMissing(ctx, 'claude'), 1); // only beta
  assert.ok(fs.lstatSync(at('.claude/skills/omega')).isDirectory());
  ops.disable(ctx, 'omega');
  ops.enable(ctx, 'omega');
  assert.equal(get(ctx, 'omega').links.claude.state, 'source');
  golden.apply(ctx, 'claude');
  assert.ok(fs.lstatSync(at('.claude/skills/omega')).isDirectory());
  assert.equal(get(ctx, 'omega').links.agents.state, 'linked');
});

test('agents that load another directory see skills without links', (t) => {
  const { at, ctx } = world(t);
  fs.mkdirSync(at('.config/opencode'), { recursive: true });
  fs.mkdirSync(at('.kiro'), { recursive: true });
  assert.deepEqual(get(ctx, 'alpha').seen.opencode, { from: 'agents', differs: false });
  assert.equal(get(ctx, 'alpha').seen.kiro, undefined);
  assert.equal(get(ctx, 'alpha').seen.claude, undefined);

  assert.equal(ops.linkMissing(ctx, 'opencode'), 0);
  assert.equal(ops.linkMissing(ctx, 'kiro'), 2);

  ops.disable(ctx, 'alpha');
  assert.deepEqual(get(ctx, 'alpha', false).seen, {});
  ops.enable(ctx, 'alpha');

  setReadsShared(ctx, 'kiro', true);
  assert.equal(get(ctx, 'alpha').seen.kiro.from, 'agents');
  setReadsShared(ctx, 'opencode', false);
  assert.equal(get(ctx, 'alpha').seen.opencode.from, 'claude');
  assert.throws(() => setReadsShared(ctx, 'agents', true), /inválido/);
});

test('with another golden source, .agents readers depend on what .agents holds', (t) => {
  const { at, ctx } = world(t);
  fs.mkdirSync(at('.codex'), { recursive: true });
  golden.apply(ctx, 'claude');
  assert.equal(get(ctx, 'alpha').seen.codex.from, 'agents');
  ops.unlink(ctx, 'alpha', 'agents');
  assert.equal(get(ctx, 'alpha').seen.codex, undefined);
  assert.equal(ops.linkMissing(ctx, 'agents'), 1);
  skill(at('.claude/skills/gamma'), 'gamma');
  skill(at('.agents/skills/gamma'), 'other');
  assert.deepEqual(get(ctx, 'gamma').seen.codex, { from: 'agents', differs: true });
});

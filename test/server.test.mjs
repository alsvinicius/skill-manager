import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { createContext } from '../src/config.mjs';
import { createServer } from '../src/server.mjs';

test('API accepts only known hosts, origins and the custom header', async (t) => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'sm-'));
  const server = createServer(createContext({ home, data: path.join(home, 'data') }), { tailnet: null });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => {
    server.close();
    fs.rmSync(home, { recursive: true, force: true });
  });
  const { port } = server.address();
  const call = (headers, method = 'GET', url = '/api/state', body) =>
    new Promise((resolve, reject) => {
      const req = http.request({ host: '127.0.0.1', port, method, path: url, headers }, (res) => {
        res.resume();
        res.on('end', () => resolve(res.statusCode));
      });
      req.on('error', reject);
      req.end(body);
    });
  const body = JSON.stringify({ action: 'disable', name: 'nope' });
  assert.equal(await call({}), 200);
  assert.equal(await call({ host: 'evil.example' }), 403);
  assert.equal(await call({}, 'POST', '/api/action', body), 403);
  assert.equal(await call({ 'x-skill-manager': '1', origin: 'http://evil.example' }, 'POST', '/api/action', body), 403);
  assert.equal(await call({ 'x-skill-manager': '1' }, 'POST', '/api/action', body), 409);
  assert.equal(await call({}, 'GET', '/..%2fpackage.json'), 404);
});

test('Editar opens the editor on the skill directory, never a client-chosen path', async (t) => {
  const home = fs.mkdtempSync(path.join(os.tmpdir(), 'sm-'));
  const bin = path.join(home, 'bin');
  const log = path.join(home, 'opened');
  const dir = path.join(home, '.agents/skills/alpha');
  fs.mkdirSync(dir, { recursive: true });
  fs.writeFileSync(path.join(dir, 'SKILL.md'), '---\nname: alpha\n---\n');
  fs.mkdirSync(bin);
  fs.writeFileSync(path.join(bin, 'code'), `#!/bin/sh\nprintf '%s' "$1" > '${log}'\n`, { mode: 0o755 });
  const previous = process.env.PATH;
  process.env.PATH = `${bin}:${previous}`;
  const server = createServer(createContext({ home, data: path.join(home, 'data') }), { tailnet: null });
  await new Promise((resolve) => server.listen(0, '127.0.0.1', resolve));
  t.after(() => {
    process.env.PATH = previous;
    server.close();
    fs.rmSync(home, { recursive: true, force: true });
  });
  const res = await fetch(`http://127.0.0.1:${server.address().port}/api/action`, {
    method: 'POST',
    headers: { 'x-skill-manager': '1' },
    body: JSON.stringify({ action: 'open', name: 'alpha', path: '/etc' }),
  });
  assert.equal(res.status, 200);
  for (let i = 0; i < 50 && !fs.existsSync(log); i++) await new Promise((r) => setTimeout(r, 20));
  assert.equal(fs.readFileSync(log, 'utf8'), fs.realpathSync(dir));
});

// Start the panel in the background and return once it answers.
import { spawn } from 'node:child_process';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import { createContext, ROOT } from '../src/config.mjs';

const { data } = createContext();
const port = Number(process.env.WEB_PORT ?? 30040);
const pidFile = path.join(data, 'server.pid');
const probe = () =>
  new Promise((resolve) => {
    http
      .get({ host: '127.0.0.1', port, path: '/api/state' }, (res) => {
        res.resume();
        resolve(res.statusCode === 200);
      })
      .on('error', () => resolve(false));
  });

const alive = (pid) => {
  try {
    return fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').includes(path.join(ROOT, 'src/server.mjs'));
  } catch {
    return false;
  }
};

fs.mkdirSync(data, { recursive: true });
const previous = fs.existsSync(pidFile) ? Number(fs.readFileSync(pidFile, 'utf8')) : 0;
if (previous && alive(previous)) {
  console.log(`Já em execução em http://127.0.0.1:${port} (pid ${previous})`);
  process.exit(0);
}
if (await probe()) {
  console.error(`A porta ${port} já está em uso por outro processo.`);
  process.exit(1);
}
const log = fs.openSync(path.join(data, 'server.log'), 'a');
const child = spawn(process.execPath, [path.join(ROOT, 'src/server.mjs')], {
  detached: true,
  stdio: ['ignore', log, log],
  env: { ...process.env, WEB_PORT: String(port) },
});
child.unref();
fs.writeFileSync(pidFile, String(child.pid));
for (let i = 0; i < 50; i++) {
  await new Promise((r) => setTimeout(r, 100));
  if (await probe()) {
    console.log(`Skill Manager em http://127.0.0.1:${port}`);
    process.exit(0);
  }
}
console.error('O servidor não respondeu; veja data/local/server.log');
process.exit(1);

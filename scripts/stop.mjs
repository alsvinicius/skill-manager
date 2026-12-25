// Stop the background panel started by this checkout. Safe to repeat.
import fs from 'node:fs';
import path from 'node:path';
import { createContext, ROOT } from '../src/config.mjs';

const pidFile = path.join(createContext().data, 'server.pid');
if (fs.existsSync(pidFile)) {
  const pid = Number(fs.readFileSync(pidFile, 'utf8'));
  try {
    // Only signal the process if it is still our server (pids get reused).
    if (fs.readFileSync(`/proc/${pid}/cmdline`, 'utf8').includes(path.join(ROOT, 'src/server.mjs'))) {
      process.kill(pid);
      console.log(`Parado (pid ${pid}).`);
    }
  } catch (error) {
    if (error.code !== 'ENOENT') throw error;
  }
  fs.rmSync(pidFile);
}

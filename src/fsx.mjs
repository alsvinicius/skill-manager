// Small filesystem helpers. Every mutation goes through a journal so it can be rolled back.
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';

export class UserError extends Error {}

export function lstat(p) {
  try {
    return fs.lstatSync(p);
  } catch (error) {
    if (error.code === 'ENOENT' || error.code === 'ENOTDIR') return null;
    throw error;
  }
}

export function realpath(p) {
  try {
    return fs.realpathSync(p);
  } catch {
    return null;
  }
}

/** Absolute path a symlink points to (not resolved further). */
export function linkTarget(p) {
  const parent = realpath(path.dirname(p)) ?? path.dirname(p);
  return path.resolve(parent, fs.readlinkSync(p));
}

/** Relative link text from the real parent of `from` to `to`. */
export function relativeLink(from, to) {
  const parent = realpath(path.dirname(from)) ?? path.dirname(from);
  const target = path.join(realpath(path.dirname(to)) ?? path.dirname(to), path.basename(to));
  return path.relative(parent, target);
}

function rename(from, to) {
  try {
    fs.renameSync(from, to);
  } catch (error) {
    if (error.code !== 'EXDEV') throw error;
    fs.cpSync(from, to, { recursive: true, verbatimSymlinks: true, errorOnExist: true, force: false });
    fs.rmSync(from, { recursive: true });
  }
}

/** Run `work(journal)`; if it throws, undo every step already applied. */
export function transaction(work) {
  const undo = [];
  const journal = {
    move(from, to) {
      if (lstat(to)) throw new UserError(`Destino já existe: ${to}`);
      fs.mkdirSync(path.dirname(to), { recursive: true });
      rename(from, to);
      undo.push(() => rename(to, from));
    },
    link(text, at) {
      fs.mkdirSync(path.dirname(at), { recursive: true });
      fs.symlinkSync(text, at);
      undo.push(() => fs.unlinkSync(at));
    },
    unlink(at) {
      const text = fs.readlinkSync(at);
      fs.unlinkSync(at);
      undo.push(() => fs.symlinkSync(text, at));
    },
  };
  try {
    return work(journal);
  } catch (error) {
    for (const step of undo.reverse()) {
      try {
        step();
      } catch (failure) {
        console.error('rollback:', failure.message);
      }
    }
    throw error;
  }
}

const IGNORED = new Set(['.git', '__pycache__', '.DS_Store']);

export function hashDir(dir) {
  const hash = crypto.createHash('sha256');
  const walk = (current, rel) => {
    for (const entry of fs.readdirSync(current, { withFileTypes: true }).sort((a, b) => a.name.localeCompare(b.name))) {
      if (IGNORED.has(entry.name)) continue;
      const full = path.join(current, entry.name);
      const name = `${rel}/${entry.name}`;
      if (entry.isDirectory()) walk(full, name);
      else if (entry.isSymbolicLink()) hash.update(`L${name}\0${fs.readlinkSync(full)}\0`);
      else if (entry.isFile()) {
        const body = fs.readFileSync(full);
        hash.update(`F${name}\0${body.length}\0`).update(body);
      }
    }
  };
  walk(dir, '');
  return hash.digest('hex');
}

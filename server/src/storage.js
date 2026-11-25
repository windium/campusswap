// Every photo file goes through this module: save, read and delete.
// Files live in UPLOAD_DIR; only the key is stored in the database.
import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { config } from './config.js';

const KEY_PATTERN = /^[0-9a-f-]{36}\.(jpg|png|webp)$/;

export const isValidKey = (key) => KEY_PATTERN.test(key);

function fileFor(key) {
  if (!isValidKey(key)) throw new Error(`Invalid storage key: ${key}`);
  return path.join(config.uploadDir, key);
}

export async function save(buffer, extension) {
  await fs.mkdir(config.uploadDir, { recursive: true });
  const key = `${randomUUID()}.${extension}`;
  await fs.writeFile(fileFor(key), buffer);
  return key;
}

export async function exists(key) {
  if (!isValidKey(key)) return false;
  try {
    await fs.access(fileFor(key));
    return true;
  } catch {
    return false;
  }
}

export function filePath(key) {
  return fileFor(key);
}

export async function remove(key) {
  try {
    await fs.unlink(fileFor(key));
  } catch (err) {
    if (err.code !== 'ENOENT') throw err;
  }
}

// The public URL path the client uses in <img src>.
export const urlFor = (key) => (key ? `/api/photos/${key}` : null);

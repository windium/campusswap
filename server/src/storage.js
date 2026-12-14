// Every photo file goes through this module: save, read and delete.
// By default files live in UPLOAD_DIR on disk. On Cloudflare Workers (no disk) the worker entry
// switches the backend to an R2 bucket with useBackend(r2Backend(env.PHOTOS)).
// Only the key is stored in the database.
import fs from 'node:fs/promises';
import path from 'node:path';
import { randomUUID } from 'node:crypto';
import { config } from './config.js';

const KEY_PATTERN = /^[0-9a-f-]{36}\.(jpg|png|webp)$/;
const CONTENT_TYPES = { jpg: 'image/jpeg', png: 'image/png', webp: 'image/webp' };

export const isValidKey = (key) => KEY_PATTERN.test(key);
const contentTypeOf = (key) => CONTENT_TYPES[key.split('.').pop()];

// --- Backends: each one has put, get (returns a Buffer or null), exists and remove ---

function diskBackend(dir) {
  const fileFor = (key) => path.join(dir, key);
  return {
    async put(key, buffer) {
      await fs.mkdir(dir, { recursive: true });
      await fs.writeFile(fileFor(key), buffer);
    },
    async get(key) {
      try {
        return await fs.readFile(fileFor(key));
      } catch (err) {
        if (err.code === 'ENOENT') return null;
        throw err;
      }
    },
    async exists(key) {
      try {
        await fs.access(fileFor(key));
        return true;
      } catch {
        return false;
      }
    },
    async remove(key) {
      try {
        await fs.unlink(fileFor(key));
      } catch (err) {
        if (err.code !== 'ENOENT') throw err;
      }
    },
  };
}

export function r2Backend(bucket) {
  return {
    async put(key, buffer) {
      await bucket.put(key, buffer, { httpMetadata: { contentType: contentTypeOf(key) } });
    },
    async get(key) {
      const object = await bucket.get(key);
      return object ? Buffer.from(await object.arrayBuffer()) : null;
    },
    async exists(key) {
      return (await bucket.head(key)) !== null;
    },
    async remove(key) {
      await bucket.delete(key);
    },
  };
}

let backend = diskBackend(config.uploadDir);
export function useBackend(next) {
  backend = next;
}

// --- The functions the rest of the server uses ---

export async function save(buffer, extension) {
  const key = `${randomUUID()}.${extension}`;
  await backend.put(key, buffer);
  return key;
}

export async function exists(key) {
  return isValidKey(key) && backend.exists(key);
}

// Returns { body, contentType } or null.
export async function read(key) {
  if (!isValidKey(key)) return null;
  const body = await backend.get(key);
  return body ? { body, contentType: contentTypeOf(key) } : null;
}

export async function remove(key) {
  if (isValidKey(key)) await backend.remove(key);
}

// The public URL path the client uses in <img src>.
export const urlFor = (key) => (key ? `/api/photos/${key}` : null);

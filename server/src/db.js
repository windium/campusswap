// Database access for the whole server.
// - Node.js (local): one shared connection pool.
// - Cloudflare Workers: a connection cannot be shared between requests, so every query (or
//   transaction) opens its own client. Hyperdrive keeps the real connections to the database warm,
//   so this stays fast. The worker entry turns this on with DB_CLIENT_PER_QUERY=1.
import pg from 'pg';
import { config } from './config.js';

const perQuery = process.env.DB_CLIENT_PER_QUERY === '1';

export const pool = perQuery ? null : new pg.Pool({ connectionString: config.databaseUrl });

// On Workers the address must be read inside a request (Hyperdrive), so worker.js passes a function.
let connectionString = () => config.databaseUrl;
export function useConnectionString(getter) {
  connectionString = getter;
}

async function openClient() {
  const client = new pg.Client({ connectionString: connectionString() });
  await client.connect();
  return client;
}

// Always pass values as params ($1, $2, ...) so they are never pasted into the SQL.
export async function query(text, params = []) {
  if (!perQuery) return pool.query(text, params);
  const client = await openClient();
  try {
    return await client.query(text, params);
  } finally {
    await client.end();
  }
}

// Runs fn(client) inside BEGIN/COMMIT; rolls back if fn throws.
export async function transaction(fn) {
  const client = perQuery ? await openClient() : await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    if (perQuery) await client.end();
    else client.release();
  }
}

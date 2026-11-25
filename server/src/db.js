// One connection pool for the whole server.
import pg from 'pg';
import { config } from './config.js';

export const pool = new pg.Pool({ connectionString: config.databaseUrl });

// Always pass values as params ($1, $2, ...) so they are never pasted into the SQL.
export function query(text, params = []) {
  return pool.query(text, params);
}

// Runs fn(client) inside BEGIN/COMMIT; rolls back if fn throws.
export async function transaction(fn) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');
    const result = await fn(client);
    await client.query('COMMIT');
    return result;
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}

// Creates the tables from schema.sql. Safe to run more than once.
import fs from 'node:fs/promises';
import { pool } from '../src/db.js';

const sql = await fs.readFile(new URL('./schema.sql', import.meta.url), 'utf8');
await pool.query(sql);
console.log('Database schema is ready.');
await pool.end();

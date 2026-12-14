// Cloudflare Workers only. Must be the first import of worker.js, because config.js and db.js read
// process.env when they are loaded. Copies the Worker's secrets and settings into process.env.
// (The database address is not copied here: Hyperdrive gives it only inside a request.)
import { env } from 'cloudflare:workers';

process.env.DB_CLIENT_PER_QUERY = '1';
if (env.JWT_SECRET) process.env.JWT_SECRET = env.JWT_SECRET;
if (env.CLIENT_ORIGIN) process.env.CLIENT_ORIGIN = env.CLIENT_ORIGIN;

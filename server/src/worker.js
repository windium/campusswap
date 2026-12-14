// Entry point on Cloudflare Workers (see wrangler.jsonc). Locally the server starts from index.js.
// Workers Static Assets serves the React build; requests to /api/* reach this Express app.
import './worker-env.js';
import { env } from 'cloudflare:workers';
import { httpServerHandler } from 'cloudflare:node';
import { createApp } from './app.js';
import { useConnectionString } from './db.js';
import { useBackend, r2Backend } from './storage.js';

// Neon PostgreSQL through Hyperdrive; the address is read for each new connection.
useConnectionString(() => env.HYPERDRIVE.connectionString);
// No disk on Workers: photos go to the R2 bucket bound as PHOTOS.
useBackend(r2Backend(env.PHOTOS));

const app = createApp();
app.listen(3000);
export default httpServerHandler({ port: 3000 });

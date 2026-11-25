// Starts the HTTP server.
import { createApp } from './app.js';
import { config } from './config.js';

const app = createApp();
app.listen(config.port, () => {
  console.log(`CampusSwap API listening on http://localhost:${config.port}`);
});

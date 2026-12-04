// Builds the Express app: middleware, routers, 404 and error handling.
import express from 'express';
import cors from 'cors';
import { config } from './config.js';
import { authRouter } from './routes/auth.js';
import { listingsRouter } from './routes/listings.js';
import { photosRouter } from './routes/photos.js';
import { favoritesRouter } from './routes/favorites.js';
import { conversationsRouter } from './routes/conversations.js';
import { notFoundHandler, errorHandler } from './middleware/errors.js';

export function createApp() {
  const app = express();

  // Only the client's exact origin may call the API from a browser.
  app.use(cors({ origin: config.clientOrigin }));
  app.use(express.json({ limit: '100kb' }));

  app.use('/api/auth', authRouter);
  app.use('/api/listings', listingsRouter);
  app.use('/api/photos', photosRouter);
  app.use('/api/conversations', conversationsRouter);
  app.use('/api/favorites', favoritesRouter);
  // TODO (Ertuğrul): mount usersRouter at /api/users.
  // See docs/TASKS.md for the endpoints.

  app.use('/api', notFoundHandler);
  app.use(errorHandler);
  return app;
}

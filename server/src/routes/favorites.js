import { Router } from 'express';
import { query } from '../db.js';
import { notFound } from '../lib/httpError.js';
import * as v from '../lib/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { CARD_COLUMNS, toCard } from './listings.js';

export const favoritesRouter = Router();
favoritesRouter.use(requireAuth);

favoritesRouter.get('/', async (req, res) => {
  const { rows } = await query(
    `SELECT ${CARD_COLUMNS}
       FROM favorites f JOIN listings l ON l.id = f.listing_id
      WHERE f.user_id = $1 ORDER BY f.created_at DESC, l.id DESC`,
    [req.userId],
  );
  res.json({ items: rows.map(toCard) });
});

favoritesRouter.put('/:listingId', async (req, res) => {
  const listingId = v.id(req.params.listingId, 'Listing ID');
  const listing = await query('SELECT 1 FROM listings WHERE id = $1', [listingId]);
  if (!listing.rowCount) throw notFound('Listing not found');

  await query('INSERT INTO favorites (user_id, listing_id) VALUES ($1, $2) ON CONFLICT DO NOTHING', [
    req.userId, listingId,
  ]);
  res.status(204).end();
});

favoritesRouter.delete('/:listingId', async (req, res) => {
  const listingId = v.id(req.params.listingId, 'Listing ID');
  await query('DELETE FROM favorites WHERE user_id = $1 AND listing_id = $2', [req.userId, listingId]);
  res.status(204).end();
});

import { Router } from 'express';
import { query } from '../db.js';
import { badRequest, notFound } from '../lib/httpError.js';
import * as v from '../lib/validate.js';
import { requireAuth } from '../middleware/auth.js';
import { CARD_COLUMNS, toCard } from './listings.js';

export const usersRouter = Router();

usersRouter.patch('/me', requireAuth, async (req, res) => {
  const body = req.body ?? {};
  const fields = {};
  if (body.name !== undefined) fields.name = v.text(body.name, 'Name', { min: 2, max: 80 });
  if (body.department !== undefined) {
    fields.department = v.text(body.department, 'Department', { min: 2, max: 80 });
  }
  if (body.phone !== undefined) fields.phone = v.optionalText(body.phone, 'Phone', { max: 20 });

  const names = Object.keys(fields);
  if (!names.length) throw badRequest('Enter a name, department or phone number');
  const sets = names.map((name, i) => `${name} = $${i + 2}`);
  const { rows } = await query(
    `UPDATE users SET ${sets.join(', ')} WHERE id = $1
     RETURNING id, name, email, department, phone`,
    [req.userId, ...Object.values(fields)],
  );
  if (!rows[0]) throw notFound('User not found');
  res.json({ user: rows[0] });
});

usersRouter.get('/:id', async (req, res) => {
  const userId = v.id(req.params.id);
  const { rows } = await query(
    'SELECT id, name, department, created_at AS "createdAt" FROM users WHERE id = $1',
    [userId],
  );
  if (!rows[0]) throw notFound('User not found');

  const listings = await query(
    `SELECT ${CARD_COLUMNS} FROM listings l
      WHERE l.seller_id = $1 AND l.status IN ('active', 'reserved')
      ORDER BY l.created_at DESC, l.id DESC`,
    [userId],
  );
  res.json({ user: rows[0], listings: listings.rows.map(toCard) });
});

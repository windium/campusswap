// /api/listings: browse, search, read, create, edit, change status, delete.
import { Router } from 'express';
import { query, transaction } from '../db.js';
import * as v from '../lib/validate.js';
import { badRequest, forbidden, notFound } from '../lib/httpError.js';
import { requireAuth } from '../middleware/auth.js';
import * as storage from '../storage.js';

export const listingsRouter = Router();

const PAGE_SIZE = 12;
const SORTS = {
  newest: 'l.created_at DESC, l.id DESC',
  price_asc: 'l.price ASC, l.created_at DESC',
  price_desc: 'l.price DESC, l.created_at DESC',
};

// Card fields shared by every list endpoint (use with "FROM listings l"). photo_key = first photo.
export const CARD_COLUMNS = `
  l.id, l.title, l.price, l.category, l.condition, l.location, l.status, l.created_at,
  (SELECT p.storage_key FROM listing_photos p WHERE p.listing_id = l.id ORDER BY p.position LIMIT 1) AS photo_key`;

export const toCard = (row) => ({
  id: row.id,
  title: row.title,
  price: row.price,
  category: row.category,
  condition: row.condition,
  location: row.location,
  status: row.status,
  createdAt: row.created_at,
  photoUrl: storage.urlFor(row.photo_key),
});

// Reads and validates the editable fields. With partial = true, missing fields are skipped.
function readListingFields(body, { partial = false } = {}) {
  const fields = {};
  const has = (name) => !partial || body[name] !== undefined;
  if (has('title')) fields.title = v.text(body.title, 'Title', { min: 3, max: 100 });
  if (has('description')) fields.description = v.text(body.description, 'Description', { min: 10, max: 2000 });
  if (has('price')) fields.price = v.integer(body.price, 'Price', { min: 0, max: 100000 });
  if (has('category')) fields.category = v.oneOf(body.category, 'Category', v.CATEGORIES);
  if (has('condition')) fields.condition = v.oneOf(body.condition, 'Condition', v.CONDITIONS);
  if (has('location')) fields.location = v.text(body.location, 'Meeting point', { min: 2, max: 100 });
  return fields;
}

// Checks that every key is a real uploaded file that no other listing uses yet.
async function checkPhotoKeys(keys, client, listingId = null) {
  for (const key of keys) {
    if (!(await storage.exists(key))) throw badRequest('One of the photos was not uploaded');
  }
  const { rows } = await client.query(
    'SELECT storage_key FROM listing_photos WHERE storage_key = ANY($1) AND listing_id IS DISTINCT FROM $2',
    [keys, listingId],
  );
  if (rows.length > 0) throw badRequest('One of the photos belongs to another listing');
}

async function insertPhotos(client, listingId, keys) {
  for (const [index, key] of keys.entries()) {
    await client.query('INSERT INTO listing_photos (listing_id, storage_key, position) VALUES ($1, $2, $3)', [
      listingId,
      key,
      index + 1,
    ]);
  }
}

// Loads a listing and checks that the logged-in user owns it.
async function loadOwnListing(listingId, userId) {
  const { rows } = await query('SELECT * FROM listings WHERE id = $1', [listingId]);
  if (!rows[0]) throw notFound('Listing not found');
  if (rows[0].seller_id !== userId) throw forbidden('Only the seller can change this listing');
  return rows[0];
}

async function loadListingDetail(listingId) {
  const { rows } = await query(
    `SELECT l.*, u.name AS seller_name, u.department AS seller_department
       FROM listings l JOIN users u ON u.id = l.seller_id
      WHERE l.id = $1`,
    [listingId],
  );
  const row = rows[0];
  if (!row) return null;
  const photos = await query(
    'SELECT storage_key FROM listing_photos WHERE listing_id = $1 ORDER BY position',
    [listingId],
  );
  return {
    id: row.id,
    title: row.title,
    description: row.description,
    price: row.price,
    category: row.category,
    condition: row.condition,
    location: row.location,
    status: row.status,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
    photos: photos.rows.map((p) => ({ key: p.storage_key, url: storage.urlFor(p.storage_key) })),
    seller: { id: row.seller_id, name: row.seller_name, department: row.seller_department },
  };
}

// GET /api/listings?q=&category=&condition=&minPrice=&maxPrice=&sort=&page=
listingsRouter.get('/', async (req, res) => {
  const where = ["l.status IN ('active', 'reserved')"];
  const params = [];
  const add = (value) => {
    params.push(value);
    return `$${params.length}`;
  };

  const q = typeof req.query.q === 'string' ? req.query.q.trim() : '';
  if (q) {
    where.push(`to_tsvector('simple', l.title || ' ' || l.description) @@ plainto_tsquery('simple', ${add(q)})`);
  }
  if (req.query.category) where.push(`l.category = ${add(v.oneOf(req.query.category, 'category', v.CATEGORIES))}`);
  if (req.query.condition) {
    // condition may be one value or a comma-separated list, e.g. "New,Like new"
    const conditions = String(req.query.condition).split(',').map((c) => v.oneOf(c, 'condition', v.CONDITIONS));
    where.push(`l.condition = ANY(${add(conditions)})`);
  }
  if (req.query.minPrice) where.push(`l.price >= ${add(v.integer(req.query.minPrice, 'minPrice', { min: 0 }))}`);
  if (req.query.maxPrice) where.push(`l.price <= ${add(v.integer(req.query.maxPrice, 'maxPrice', { min: 0 }))}`);

  const sort = req.query.sort ? v.oneOf(req.query.sort, 'sort', Object.keys(SORTS)) : 'newest';
  const page = req.query.page ? v.integer(req.query.page, 'page', { min: 1 }) : 1;

  const whereSql = where.join(' AND ');
  const countResult = await query(`SELECT count(*)::int AS total FROM listings l WHERE ${whereSql}`, params);
  const total = countResult.rows[0].total;

  const { rows } = await query(
    `SELECT ${CARD_COLUMNS} FROM listings l WHERE ${whereSql}
      ORDER BY ${SORTS[sort]}
      LIMIT ${PAGE_SIZE} OFFSET ${(page - 1) * PAGE_SIZE}`,
    params,
  );

  res.json({
    items: rows.map(toCard),
    page,
    pageSize: PAGE_SIZE,
    total,
    totalPages: Math.max(1, Math.ceil(total / PAGE_SIZE)),
  });
});

// GET /api/listings/mine: the seller's own listings in every status (dashboard).
listingsRouter.get('/mine', requireAuth, async (req, res) => {
  const { rows } = await query(
    `SELECT ${CARD_COLUMNS} FROM listings l WHERE l.seller_id = $1 ORDER BY l.created_at DESC`,
    [req.userId],
  );
  res.json({ items: rows.map(toCard) });
});

// GET /api/listings/:id
listingsRouter.get('/:id', async (req, res) => {
  const listing = await loadListingDetail(v.id(req.params.id));
  if (!listing) throw notFound('Listing not found');
  res.json({ listing });
});

// POST /api/listings  { title, description, price, category, condition, location, photoKeys: [] }
listingsRouter.post('/', requireAuth, async (req, res) => {
  const body = req.body ?? {};
  const fields = readListingFields(body);
  const keys = v.photoKeys(body.photoKeys);

  const listingId = await transaction(async (client) => {
    await checkPhotoKeys(keys, client);
    const { rows } = await client.query(
      `INSERT INTO listings (seller_id, title, description, price, category, condition, location)
       VALUES ($1, $2, $3, $4, $5, $6, $7) RETURNING id`,
      [req.userId, fields.title, fields.description, fields.price, fields.category, fields.condition, fields.location],
    );
    await insertPhotos(client, rows[0].id, keys);
    return rows[0].id;
  });

  res.status(201).json({ listing: await loadListingDetail(listingId) });
});

// PATCH /api/listings/:id  any of the fields above; photoKeys replaces the whole photo list.
listingsRouter.patch('/:id', requireAuth, async (req, res) => {
  const listingId = v.id(req.params.id);
  await loadOwnListing(listingId, req.userId);
  const body = req.body ?? {};
  const fields = readListingFields(body, { partial: true });
  const keys = body.photoKeys !== undefined ? v.photoKeys(body.photoKeys) : null;

  const removedKeys = await transaction(async (client) => {
    const names = Object.keys(fields);
    if (names.length > 0) {
      const sets = names.map((name, i) => `${name} = $${i + 2}`);
      await client.query(`UPDATE listings SET ${sets.join(', ')}, updated_at = now() WHERE id = $1`, [
        listingId,
        ...names.map((name) => fields[name]),
      ]);
    }
    if (!keys) return [];
    await checkPhotoKeys(keys, client, listingId);
    const old = await client.query('SELECT storage_key FROM listing_photos WHERE listing_id = $1', [listingId]);
    await client.query('DELETE FROM listing_photos WHERE listing_id = $1', [listingId]);
    await insertPhotos(client, listingId, keys);
    await client.query('UPDATE listings SET updated_at = now() WHERE id = $1', [listingId]);
    return old.rows.map((r) => r.storage_key).filter((key) => !keys.includes(key));
  });

  // Delete files only after the database change succeeded.
  await Promise.all(removedKeys.map(storage.remove));
  res.json({ listing: await loadListingDetail(listingId) });
});

// PATCH /api/listings/:id/status  { status: 'active' | 'reserved' | 'sold' }
listingsRouter.patch('/:id/status', requireAuth, async (req, res) => {
  const listingId = v.id(req.params.id);
  await loadOwnListing(listingId, req.userId);
  const status = v.oneOf(req.body?.status, 'Status', v.STATUSES);
  await query('UPDATE listings SET status = $2, updated_at = now() WHERE id = $1', [listingId, status]);
  res.json({ listing: await loadListingDetail(listingId) });
});

// DELETE /api/listings/:id  (photos, favorites and conversations go with it)
listingsRouter.delete('/:id', requireAuth, async (req, res) => {
  const listingId = v.id(req.params.id);
  await loadOwnListing(listingId, req.userId);
  const photos = await query('SELECT storage_key FROM listing_photos WHERE listing_id = $1', [listingId]);
  await query('DELETE FROM listings WHERE id = $1', [listingId]);
  await Promise.all(photos.rows.map((p) => storage.remove(p.storage_key)));
  res.status(204).end();
});

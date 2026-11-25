// /api/conversations: inbox, open a conversation about a listing, read and send messages.
import { Router } from 'express';
import { query } from '../db.js';
import * as v from '../lib/validate.js';
import { badRequest, forbidden, notFound } from '../lib/httpError.js';
import { requireAuth } from '../middleware/auth.js';
import * as storage from '../storage.js';

export const conversationsRouter = Router();
conversationsRouter.use(requireAuth);

const FIRST_PHOTO = `(SELECT p.storage_key FROM listing_photos p WHERE p.listing_id = l.id ORDER BY p.position LIMIT 1)`;

// Unread = messages from the other person newer than my last visit to the conversation.
const UNREAD_COUNT = `
  (SELECT count(*)::int FROM messages m
    WHERE m.conversation_id = c.id AND m.sender_id <> $1
      AND m.created_at > CASE WHEN c.buyer_id = $1 THEN c.buyer_last_read_at ELSE c.seller_last_read_at END)`;

async function loadParticipantConversation(conversationId, userId) {
  const { rows } = await query('SELECT * FROM conversations WHERE id = $1', [conversationId]);
  const conversation = rows[0];
  if (!conversation) throw notFound('Conversation not found');
  if (conversation.buyer_id !== userId && conversation.seller_id !== userId) {
    throw forbidden('You are not part of this conversation');
  }
  return conversation;
}

const toMessage = (row) => ({
  id: row.id,
  senderId: row.sender_id,
  body: row.body,
  createdAt: row.created_at,
});

// GET /api/conversations: inbox, newest activity first.
conversationsRouter.get('/', async (req, res) => {
  const { rows } = await query(
    `SELECT c.id, c.last_message_at, c.created_at,
            l.id AS listing_id, l.title AS listing_title, l.price AS listing_price, l.status AS listing_status,
            ${FIRST_PHOTO} AS photo_key,
            other.id AS other_id, other.name AS other_name,
            last.body AS last_body, last.sender_id AS last_sender_id,
            ${UNREAD_COUNT} AS unread
       FROM conversations c
       JOIN listings l ON l.id = c.listing_id
       JOIN users other ON other.id = CASE WHEN c.buyer_id = $1 THEN c.seller_id ELSE c.buyer_id END
       LEFT JOIN LATERAL (
         SELECT body, sender_id FROM messages m WHERE m.conversation_id = c.id
          ORDER BY m.created_at DESC, m.id DESC LIMIT 1
       ) last ON true
      WHERE c.buyer_id = $1 OR c.seller_id = $1
      ORDER BY COALESCE(c.last_message_at, c.created_at) DESC`,
    [req.userId],
  );
  res.json({
    conversations: rows.map((r) => ({
      id: r.id,
      listing: {
        id: r.listing_id,
        title: r.listing_title,
        price: r.listing_price,
        status: r.listing_status,
        photoUrl: storage.urlFor(r.photo_key),
      },
      otherUser: { id: r.other_id, name: r.other_name },
      lastMessage: r.last_body ? { body: r.last_body, fromMe: r.last_sender_id === req.userId } : null,
      lastMessageAt: r.last_message_at,
      unreadCount: r.unread,
    })),
  });
});

// GET /api/conversations/unread-count: total for the navbar badge.
conversationsRouter.get('/unread-count', async (req, res) => {
  const { rows } = await query(
    `SELECT COALESCE(sum(${UNREAD_COUNT}), 0)::int AS total
       FROM conversations c WHERE c.buyer_id = $1 OR c.seller_id = $1`,
    [req.userId],
  );
  res.json({ unreadCount: rows[0].total });
});

// POST /api/conversations { listingId }: opens the buyer's conversation, or returns the existing one.
conversationsRouter.post('/', async (req, res) => {
  const listingId = v.id(req.body?.listingId, 'listingId');
  const { rows } = await query('SELECT id, seller_id, status FROM listings WHERE id = $1', [listingId]);
  const listing = rows[0];
  if (!listing) throw notFound('Listing not found');
  if (listing.seller_id === req.userId) throw badRequest('This is your own listing');

  const existing = await query('SELECT id FROM conversations WHERE listing_id = $1 AND buyer_id = $2', [
    listingId,
    req.userId,
  ]);
  if (existing.rows[0]) return res.json({ id: existing.rows[0].id, created: false });

  if (listing.status === 'sold') throw badRequest('This item is already sold');
  const created = await query(
    `INSERT INTO conversations (listing_id, buyer_id, seller_id) VALUES ($1, $2, $3)
     ON CONFLICT (listing_id, buyer_id) DO UPDATE SET listing_id = EXCLUDED.listing_id
     RETURNING id`,
    [listingId, req.userId, listing.seller_id],
  );
  res.status(201).json({ id: created.rows[0].id, created: true });
});

// GET /api/conversations/:id/messages: the thread; also marks it as read for me.
conversationsRouter.get('/:id/messages', async (req, res) => {
  const conversation = await loadParticipantConversation(v.id(req.params.id), req.userId);
  const isBuyer = conversation.buyer_id === req.userId;

  const info = await query(
    `SELECT l.id, l.title, l.price, l.status, ${FIRST_PHOTO} AS photo_key, u.id AS other_id, u.name AS other_name
       FROM listings l, users u
      WHERE l.id = $1 AND u.id = $2`,
    [conversation.listing_id, isBuyer ? conversation.seller_id : conversation.buyer_id],
  );
  const messages = await query(
    'SELECT id, sender_id, body, created_at FROM messages WHERE conversation_id = $1 ORDER BY created_at, id',
    [conversation.id],
  );
  await query(
    `UPDATE conversations SET ${isBuyer ? 'buyer_last_read_at' : 'seller_last_read_at'} = now() WHERE id = $1`,
    [conversation.id],
  );

  const row = info.rows[0];
  res.json({
    conversation: {
      id: conversation.id,
      role: isBuyer ? 'buyer' : 'seller',
      listing: { id: row.id, title: row.title, price: row.price, status: row.status, photoUrl: storage.urlFor(row.photo_key) },
      otherUser: { id: row.other_id, name: row.other_name },
    },
    messages: messages.rows.map(toMessage),
  });
});

// POST /api/conversations/:id/messages { body }
conversationsRouter.post('/:id/messages', async (req, res) => {
  const conversation = await loadParticipantConversation(v.id(req.params.id), req.userId);
  const body = v.text(req.body?.body, 'Message', { min: 1, max: 1000 });
  const isBuyer = conversation.buyer_id === req.userId;

  const { rows } = await query(
    'INSERT INTO messages (conversation_id, sender_id, body) VALUES ($1, $2, $3) RETURNING *',
    [conversation.id, req.userId, body],
  );
  // My own message counts as read by me.
  await query(
    `UPDATE conversations SET last_message_at = $2, ${isBuyer ? 'buyer_last_read_at' : 'seller_last_read_at'} = $2
      WHERE id = $1`,
    [conversation.id, rows[0].created_at],
  );
  res.status(201).json({ message: toMessage(rows[0]) });
});

// API tests for Selim's endpoints (auth, listings, photos, conversations).
// Needs a running server with demo data:  npm run db:seed && npm run dev   (then in another terminal)  npm test
// API_URL can point somewhere else, e.g. API_URL=http://localhost:4000 npm test
import { describe, it, before } from 'node:test';
import assert from 'node:assert/strict';

const API = `${process.env.API_URL || 'http://localhost:3000'}/api`;
const DEMO_PASSWORD = 'campusswap123'; // from db/seed.js, local testing only
// A valid 1x1 PNG image.
const PNG = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==',
  'base64',
);

async function call(method, path, { token, json, body, type } = {}) {
  const headers = {};
  if (token) headers.Authorization = `Bearer ${token}`;
  if (json !== undefined) headers['Content-Type'] = 'application/json';
  if (type) headers['Content-Type'] = type;
  const res = await fetch(API + path, {
    method,
    headers,
    body: json !== undefined ? JSON.stringify(json) : body,
  });
  const data = res.status === 204 ? null : await res.json().catch(() => null);
  return { status: res.status, data };
}

async function login(email) {
  const { status, data } = await call('POST', '/auth/login', { json: { email, password: DEMO_PASSWORD } });
  assert.equal(status, 200, `login ${email}`);
  return data.token;
}

async function upload(token) {
  const { status, data } = await call('POST', '/photos', { token, body: PNG, type: 'image/png' });
  assert.equal(status, 201);
  return data.key;
}

const newListing = (photoKeys) => ({
  title: 'Test item',
  description: 'A description that is long enough',
  price: 10,
  category: 'Other',
  condition: 'Good',
  location: 'Library',
  photoKeys,
});

let seller;
let buyer;
let student;

before(async () => {
  try {
    await fetch(`${API}/listings`);
  } catch {
    throw new Error(`The API is not running at ${API}. Start it with "npm run dev" first.`);
  }
  seller = await login('seller@demo.edu.tr');
  buyer = await login('buyer@demo.edu.tr');
  student = await login('student@demo.edu.tr');
});

describe('auth', () => {
  it('rejects emails that are not .edu.tr', async () => {
    const { status } = await call('POST', '/auth/register', {
      json: { name: 'Test User', email: 'test@gmail.com', password: 'secret123', department: 'CS' },
    });
    assert.equal(status, 400);
  });

  it('rejects passwords shorter than 8 characters', async () => {
    const { status } = await call('POST', '/auth/register', {
      json: { name: 'Test User', email: 'short@uni.edu.tr', password: '123', department: 'CS' },
    });
    assert.equal(status, 400);
  });

  it('registers once, then answers 409 for the same email', async () => {
    const email = `test${Date.now()}@uni.edu.tr`;
    const fields = { name: 'Test User', email, password: 'secret123', department: 'CS' };
    const first = await call('POST', '/auth/register', { json: fields });
    assert.equal(first.status, 201);
    assert.ok(first.data.token);
    assert.equal(first.data.user.email, email);
    assert.equal(first.data.user.password_hash, undefined);
    const second = await call('POST', '/auth/register', { json: fields });
    assert.equal(second.status, 409);
  });

  it('gives the same 401 for a wrong password', async () => {
    const { status } = await call('POST', '/auth/login', { json: { email: 'seller@demo.edu.tr', password: 'wrong' } });
    assert.equal(status, 401);
  });

  it('returns the current user for a valid token, 401 otherwise', async () => {
    assert.equal((await call('GET', '/auth/me', { token: seller })).data.user.email, 'seller@demo.edu.tr');
    assert.equal((await call('GET', '/auth/me')).status, 401);
    assert.equal((await call('GET', '/auth/me', { token: 'not-a-token' })).status, 401);
  });
});

describe('browse and search', () => {
  it('lists active and reserved listings, 12 per page', async () => {
    const { data } = await call('GET', '/listings');
    assert.ok(data.items.length <= 12);
    assert.equal(data.pageSize, 12);
    assert.ok(data.items.every((l) => l.status === 'active' || l.status === 'reserved'));
  });

  it('finds listings by keyword', async () => {
    const { data } = await call('GET', '/listings?q=calculus');
    assert.ok(data.items.some((l) => l.title.includes('Calculus')));
  });

  it('filters by category and sorts by price', async () => {
    const { data } = await call('GET', '/listings?category=Electronics&sort=price_asc');
    assert.ok(data.items.length > 0);
    assert.ok(data.items.every((l) => l.category === 'Electronics'));
    const prices = data.items.map((l) => l.price);
    assert.deepEqual(prices, [...prices].sort((a, b) => a - b));
  });

  it('filters by condition list and max price', async () => {
    const { data } = await call('GET', '/listings?condition=New,Like%20new&maxPrice=200');
    assert.ok(data.items.every((l) => ['New', 'Like new'].includes(l.condition) && l.price <= 200));
  });

  it('answers 400 for an unknown sort, 404 for a missing listing', async () => {
    assert.equal((await call('GET', '/listings?sort=nope')).status, 400);
    assert.equal((await call('GET', '/listings/999999')).status, 404);
  });
});

describe('photos and listing changes', () => {
  it('only accepts real JPG/PNG/WebP files from logged-in users', async () => {
    assert.equal((await call('POST', '/photos', { body: PNG, type: 'image/png' })).status, 401);
    const text = await call('POST', '/photos', { token: seller, body: 'hello', type: 'image/png' });
    assert.equal(text.status, 400);
    const big = await call('POST', '/photos', { token: seller, body: Buffer.alloc(6 * 1024 * 1024), type: 'image/jpeg' });
    assert.equal(big.status, 413);
  });

  it('creates, edits, changes status and deletes a listing; only the owner may', async () => {
    const [k1, k2] = [await upload(seller), await upload(seller)];
    assert.equal((await call('POST', '/listings', { token: seller, json: newListing([]) })).status, 400);

    const created = await call('POST', '/listings', { token: seller, json: newListing([k1, k2]) });
    assert.equal(created.status, 201);
    const id = created.data.listing.id;
    assert.equal(created.data.listing.photos.length, 2);

    // A photo cannot be used by two listings.
    assert.equal((await call('POST', '/listings', { token: seller, json: newListing([k1]) })).status, 400);

    assert.equal((await call('PATCH', `/listings/${id}`, { token: buyer, json: { price: 5 } })).status, 403);
    const edited = await call('PATCH', `/listings/${id}`, { token: seller, json: { price: 15, photoKeys: [k2] } });
    assert.equal(edited.data.listing.price, 15);
    assert.equal((await call('GET', `/photos/${k1}`)).status, 404, 'removed photo is deleted');

    const sold = await call('PATCH', `/listings/${id}/status`, { token: seller, json: { status: 'sold' } });
    assert.equal(sold.data.listing.status, 'sold');
    const mine = await call('GET', '/listings/mine', { token: seller });
    assert.ok(mine.data.items.some((l) => l.id === id && l.status === 'sold'));

    assert.equal((await call('DELETE', `/listings/${id}`, { token: buyer })).status, 403);
    assert.equal((await call('DELETE', `/listings/${id}`, { token: seller })).status, 204);
    assert.equal((await call('GET', `/listings/${id}`)).status, 404);
  });
});

describe('messaging', () => {
  it('does not let a seller message their own listing', async () => {
    const { data } = await call('GET', '/listings/mine', { token: seller });
    const own = data.items.find((l) => l.status !== 'sold');
    assert.equal((await call('POST', '/conversations', { token: seller, json: { listingId: own.id } })).status, 400);
  });

  it('opens one conversation per listing and buyer, and tracks unread messages', async () => {
    const { data: browse } = await call('GET', '/listings?q=lamp');
    const lamp = browse.items[0];

    const first = await call('POST', '/conversations', { token: student, json: { listingId: lamp.id } });
    assert.ok([200, 201].includes(first.status));
    const again = await call('POST', '/conversations', { token: student, json: { listingId: lamp.id } });
    assert.equal(again.data.id, first.data.id);
    const id = first.data.id;

    assert.equal((await call('GET', `/conversations/${id}/messages`, { token: buyer })).status, 403);
    assert.equal((await call('POST', `/conversations/${id}/messages`, { token: student, json: { body: '   ' } })).status, 400);

    const unread = async () =>
      (await call('GET', '/conversations', { token: seller })).data.conversations.find((c) => c.id === id)
        ?.unreadCount ?? 0;
    const before = await unread();
    const sent = await call('POST', `/conversations/${id}/messages`, { token: student, json: { body: 'Is it free?' } });
    assert.equal(sent.status, 201);
    assert.equal(await unread(), before + 1);

    const thread = await call('GET', `/conversations/${id}/messages`, { token: seller });
    assert.equal(thread.data.conversation.role, 'seller');
    assert.equal(thread.data.messages.at(-1).body, 'Is it free?');
    assert.equal(await unread(), 0, 'reading the thread marks it as read');
  });

  it('needs login for every conversation endpoint', async () => {
    assert.equal((await call('GET', '/conversations')).status, 401);
  });
});

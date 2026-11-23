// Fills the database with demo users, listings (with generated photos) and one conversation.
// WARNING: deletes all existing data first. Run with: npm run db:seed
import fs from 'node:fs/promises';
import zlib from 'node:zlib';
import { pool } from '../src/db.js';
import { hashPassword } from '../src/lib/password.js';
import * as storage from '../src/storage.js';
import { config } from '../src/config.js';

// Demo accounts. All use the same password, which is only for local testing.
const DEMO_PASSWORD = 'campusswap123';
const USERS = [
  { name: 'Demo Seller', email: 'seller@demo.edu.tr', department: 'Computer Engineering' },
  { name: 'Demo Buyer', email: 'buyer@demo.edu.tr', department: 'Nursing' },
  { name: 'Demo Student', email: 'student@demo.edu.tr', department: 'Psychology' },
];

// [sellerIndex, title, description, price, category, condition, location, status, color]
const LISTINGS = [
  [0, 'Calculus, 9th edition', 'Stewart Calculus, a few notes in pencil on the first chapters. Great for MATH101.', 250, 'Books & Notes', 'Good', 'Main library entrance', 'active', [70, 110, 180]],
  [0, 'Desk lamp', 'White LED desk lamp with three brightness levels. Works perfectly.', 0, 'Dorm & Kitchen', 'Like new', 'Dorm A lobby', 'active', [230, 190, 80]],
  [0, 'Scientific calculator', 'Casio fx-991ES Plus, allowed in most exams. Comes with its cover.', 400, 'Electronics', 'Good', 'Cafeteria', 'reserved', [60, 60, 70]],
  [1, 'Lab coat, size M', 'White lab coat, washed and ironed. Used for one semester of chemistry labs.', 150, 'Clothing & Lab Wear', 'Like new', 'Faculty of Medicine entrance', 'active', [235, 235, 240]],
  [1, 'Mini fridge', '45 litre mini fridge, quiet. I am moving out of the dorm.', 1800, 'Dorm & Kitchen', 'Good', 'Dorm B parking', 'active', [150, 160, 170]],
  [2, 'Anatomy atlas', 'Netter Atlas of Human Anatomy, 7th edition. No highlights.', 900, 'Books & Notes', 'Like new', 'Main library entrance', 'active', [170, 60, 60]],
  [2, 'Office chair', 'Adjustable office chair with arm rests. Small scratch on the base.', 1200, 'Furniture', 'Fair', 'Dorm A lobby', 'active', [40, 40, 45]],
  [2, 'Yoga mat', 'Purple yoga mat, 6 mm. Used a few times.', 120, 'Sports & Hobby', 'Like new', 'Sports hall', 'active', [140, 90, 190]],
  [0, 'Wireless mouse', 'Logitech wireless mouse with USB receiver. Batteries included.', 200, 'Electronics', 'Good', 'Engineering building', 'active', [90, 90, 100]],
  [1, 'Organic chemistry notes', 'Handwritten and scanned notes for CHEM201, full semester.', 0, 'Books & Notes', 'Good', 'Cafeteria', 'active', [80, 150, 110]],
  [2, 'Bookshelf', 'Small three-shelf wooden bookshelf, easy to carry.', 600, 'Furniture', 'Good', 'Dorm B parking', 'sold', [150, 110, 70]],
  [0, 'Kettle', 'Electric kettle, 1.7 litre. Cleaned and descaled.', 250, 'Dorm & Kitchen', 'Good', 'Dorm A lobby', 'active', [200, 80, 60]],
  [1, 'Headphones', 'Over-ear wired headphones, great for the library.', 350, 'Electronics', 'Like new', 'Main library entrance', 'active', [30, 30, 30]],
  [2, 'Badminton rackets', 'Two rackets and three shuttlecocks.', 300, 'Sports & Hobby', 'Fair', 'Sports hall', 'active', [60, 170, 200]],
];

// --- A tiny PNG writer, so the demo listings have photos without extra files ---
const CRC_TABLE = Array.from({ length: 256 }, (_, n) => {
  let c = n;
  for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
  return c >>> 0;
});
function crc32(buffer) {
  let c = 0xffffffff;
  for (const byte of buffer) c = CRC_TABLE[(c ^ byte) & 0xff] ^ (c >>> 8);
  return (c ^ 0xffffffff) >>> 0;
}
function chunk(type, data) {
  const length = Buffer.alloc(4);
  length.writeUInt32BE(data.length);
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data]);
  const crc = Buffer.alloc(4);
  crc.writeUInt32BE(crc32(body));
  return Buffer.concat([length, body, crc]);
}
function placeholderPng([r, g, b], width = 480, height = 360) {
  const rows = [];
  for (let y = 0; y < height; y++) {
    const row = Buffer.alloc(1 + width * 3); // first byte = filter type 0
    for (let x = 0; x < width; x++) {
      // A lighter diagonal band so the image is not a flat block of colour.
      const band = (x + y) % 120 < 40 ? 30 : 0;
      row[1 + x * 3] = Math.min(255, r + band);
      row[2 + x * 3] = Math.min(255, g + band);
      row[3 + x * 3] = Math.min(255, b + band);
    }
    rows.push(row);
  }
  const header = Buffer.alloc(13);
  header.writeUInt32BE(width, 0);
  header.writeUInt32BE(height, 4);
  header[8] = 8; // bit depth
  header[9] = 2; // colour type RGB
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', zlib.deflateSync(Buffer.concat(rows))),
    chunk('IEND', Buffer.alloc(0)),
  ]);
}

async function clearUploads() {
  await fs.mkdir(config.uploadDir, { recursive: true });
  for (const file of await fs.readdir(config.uploadDir)) {
    if (storage.isValidKey(file)) await storage.remove(file);
  }
}

const client = await pool.connect();
try {
  await client.query('BEGIN');
  await client.query(
    'TRUNCATE messages, conversations, favorites, listing_photos, listings, users RESTART IDENTITY CASCADE',
  );
  await clearUploads();

  const passwordHash = await hashPassword(DEMO_PASSWORD);
  const userIds = [];
  for (const user of USERS) {
    const { rows } = await client.query(
      'INSERT INTO users (name, email, password_hash, department) VALUES ($1, $2, $3, $4) RETURNING id',
      [user.name, user.email, passwordHash, user.department],
    );
    userIds.push(rows[0].id);
  }

  const listingIds = [];
  for (const [i, [seller, title, description, price, category, condition, location, status, color]] of LISTINGS.entries()) {
    // Spread creation times over the last days so "newest first" has a visible order.
    const { rows } = await client.query(
      `INSERT INTO listings (seller_id, title, description, price, category, condition, location, status, created_at, updated_at)
       VALUES ($1, $2, $3, $4, $5, $6, $7, $8, now() - make_interval(hours => $9), now() - make_interval(hours => $9))
       RETURNING id`,
      [userIds[seller], title, description, price, category, condition, location, status, i * 7],
    );
    listingIds.push(rows[0].id);
    const darker = color.map((c) => Math.max(0, c - 40));
    for (const [position, rgb] of [color, darker].entries()) {
      const key = await storage.save(placeholderPng(rgb), 'png');
      await client.query('INSERT INTO listing_photos (listing_id, storage_key, position) VALUES ($1, $2, $3)', [
        rows[0].id,
        key,
        position + 1,
      ]);
    }
  }

  // The buyer asks about the calculus book.
  const { rows: conv } = await client.query(
    `INSERT INTO conversations (listing_id, buyer_id, seller_id, buyer_last_read_at, seller_last_read_at)
     VALUES ($1, $2, $3, now() - interval '1 hour', now() - interval '2 hours') RETURNING id`,
    [listingIds[0], userIds[1], userIds[0]],
  );
  const thread = [
    [1, 'Hi, is the book still available?', 90],
    [0, 'Yes! I can meet you at the library entrance.', 80],
    [1, 'Great, tomorrow at 12?', 70],
  ];
  for (const [sender, body, minutesAgo] of thread) {
    await client.query(
      `INSERT INTO messages (conversation_id, sender_id, body, created_at)
       VALUES ($1, $2, $3, now() - make_interval(mins => $4))`,
      [conv[0].id, userIds[sender], body, minutesAgo],
    );
  }
  await client.query(
    `UPDATE conversations SET last_message_at = (SELECT max(created_at) FROM messages WHERE conversation_id = $1)
      WHERE id = $1`,
    [conv[0].id],
  );

  await client.query('COMMIT');
  console.log(`Seeded ${USERS.length} users and ${LISTINGS.length} listings.`);
  console.log(`Demo logins: ${USERS.map((u) => u.email).join(', ')} / password: ${DEMO_PASSWORD}`);
} catch (err) {
  await client.query('ROLLBACK');
  throw err;
} finally {
  client.release();
  await pool.end();
}

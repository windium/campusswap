// POST /api/auth/register, POST /api/auth/login, GET /api/auth/me
import { Router } from 'express';
import { query } from '../db.js';
import * as v from '../lib/validate.js';
import { hashPassword, verifyPassword } from '../lib/password.js';
import { createToken } from '../lib/token.js';
import { conflict, notFound, unauthorized } from '../lib/httpError.js';
import { requireAuth } from '../middleware/auth.js';

export const authRouter = Router();

// What the client may see about the logged-in user (never the password hash).
const publicUser = (row) => ({
  id: row.id,
  name: row.name,
  email: row.email,
  department: row.department,
  phone: row.phone,
});

authRouter.post('/register', async (req, res) => {
  const body = req.body ?? {};
  const name = v.text(body.name, 'Name', { min: 2, max: 80 });
  const email = v.email(body.email);
  const department = v.text(body.department, 'Department', { min: 2, max: 80 });
  const password = v.text(body.password, 'Password', { min: 8, max: 200 });

  const taken = await query('SELECT 1 FROM users WHERE email = $1', [email]);
  if (taken.rowCount > 0) throw conflict('An account with this email already exists');

  const passwordHash = await hashPassword(password);
  const { rows } = await query(
    `INSERT INTO users (name, email, password_hash, department)
     VALUES ($1, $2, $3, $4)
     RETURNING id, name, email, department, phone`,
    [name, email, passwordHash, department],
  );
  const user = rows[0];
  res.status(201).json({ token: await createToken(user.id), user: publicUser(user) });
});

authRouter.post('/login', async (req, res) => {
  const body = req.body ?? {};
  const email = typeof body.email === 'string' ? body.email.trim().toLowerCase() : '';
  const password = typeof body.password === 'string' ? body.password : '';

  const { rows } = await query('SELECT * FROM users WHERE email = $1', [email]);
  const user = rows[0];
  // Same message for "no such user" and "wrong password", so emails cannot be guessed.
  if (!user || !(await verifyPassword(password, user.password_hash))) {
    throw unauthorized('Invalid email or password');
  }
  res.json({ token: await createToken(user.id), user: publicUser(user) });
});

authRouter.get('/me', requireAuth, async (req, res) => {
  const { rows } = await query('SELECT id, name, email, department, phone FROM users WHERE id = $1', [
    req.userId,
  ]);
  if (!rows[0]) throw notFound('User not found');
  res.json({ user: publicUser(rows[0]) });
});

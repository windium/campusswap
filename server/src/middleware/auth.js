// Reads "Authorization: Bearer <token>" and puts the user id on req.userId.
import { readToken } from '../lib/token.js';
import { unauthorized } from '../lib/httpError.js';

function bearerToken(req) {
  const header = req.get('authorization') || '';
  const [scheme, token] = header.split(' ');
  return scheme === 'Bearer' && token ? token : null;
}

// Use on routes that need a logged-in user (401 otherwise).
export async function requireAuth(req, res, next) {
  const token = bearerToken(req);
  if (!token) return next(unauthorized());
  try {
    req.userId = await readToken(token);
    next();
  } catch {
    next(unauthorized('Your session has expired, please log in again'));
  }
}

// Use on public routes that show extra data to logged-in users.
export async function optionalAuth(req, res, next) {
  const token = bearerToken(req);
  if (token) {
    try {
      req.userId = await readToken(token);
    } catch {
      // An invalid token on a public route is treated as a visitor.
    }
  }
  next();
}

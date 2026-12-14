// Login tokens (JWT, HS256) signed with the JWT_SECRET from .env.
import { SignJWT, jwtVerify } from 'jose';
import { config } from '../config.js';

const secret = () => new TextEncoder().encode(config.jwtSecret);

export function createToken(userId) {
  return new SignJWT({})
    .setProtectedHeader({ alg: 'HS256' })
    .setSubject(String(userId))
    .setIssuedAt()
    .setExpirationTime('7d')
    .sign(secret());
}

// Returns the user id, or throws if the token is invalid or expired.
export async function readToken(token) {
  const { payload } = await jwtVerify(token, secret(), { algorithms: ['HS256'] });
  return Number(payload.sub);
}

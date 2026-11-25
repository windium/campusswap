// Password hashing with PBKDF2-SHA256 from the Web Crypto API (built into Node.js).
// Stored format: pbkdf2$<iterations>$<salt base64>$<hash base64>
const ITERATIONS = 100_000;
const { subtle } = globalThis.crypto;

async function derive(password, salt, iterations) {
  const key = await subtle.importKey('raw', new TextEncoder().encode(password), 'PBKDF2', false, [
    'deriveBits',
  ]);
  const bits = await subtle.deriveBits({ name: 'PBKDF2', hash: 'SHA-256', salt, iterations }, key, 256);
  return new Uint8Array(bits);
}

export async function hashPassword(password) {
  const salt = globalThis.crypto.getRandomValues(new Uint8Array(16));
  const hash = await derive(password, salt, ITERATIONS);
  return ['pbkdf2', ITERATIONS, Buffer.from(salt).toString('base64'), Buffer.from(hash).toString('base64')].join('$');
}

export async function verifyPassword(password, stored) {
  const [scheme, iterations, saltB64, hashB64] = stored.split('$');
  if (scheme !== 'pbkdf2') return false;
  const expected = Buffer.from(hashB64, 'base64');
  const actual = await derive(password, Buffer.from(saltB64, 'base64'), Number(iterations));
  // Compare every byte so the time taken does not reveal where the first difference is.
  if (actual.length !== expected.length) return false;
  let diff = 0;
  for (let i = 0; i < actual.length; i++) diff |= actual[i] ^ expected[i];
  return diff === 0;
}

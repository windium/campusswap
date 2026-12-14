// POST /api/photos (upload one image as the raw request body), GET /api/photos/:key
import express, { Router } from 'express';
import { requireAuth } from '../middleware/auth.js';
import { badRequest, notFound } from '../lib/httpError.js';
import * as storage from '../storage.js';

export const photosRouter = Router();

const MAX_BYTES = 5 * 1024 * 1024;
const TYPES = { 'image/jpeg': 'jpg', 'image/png': 'png', 'image/webp': 'webp' };

// Check the first bytes of the file, not only the Content-Type the browser sent.
function detectType(buffer) {
  if (buffer.length >= 3 && buffer[0] === 0xff && buffer[1] === 0xd8 && buffer[2] === 0xff) return 'jpg';
  if (buffer.length >= 8 && buffer.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))) {
    return 'png';
  }
  if (buffer.length >= 12 && buffer.toString('ascii', 0, 4) === 'RIFF' && buffer.toString('ascii', 8, 12) === 'WEBP') {
    return 'webp';
  }
  return null;
}

photosRouter.post(
  '/',
  requireAuth,
  express.raw({ type: Object.keys(TYPES), limit: MAX_BYTES }),
  async (req, res) => {
    if (!Buffer.isBuffer(req.body) || req.body.length === 0) {
      throw badRequest('Send a JPG, PNG or WebP image (max 5 MB)');
    }
    const extension = detectType(req.body);
    if (!extension) throw badRequest('The file is not a JPG, PNG or WebP image');
    const key = await storage.save(req.body, extension);
    res.status(201).json({ key, url: storage.urlFor(key) });
  },
);

photosRouter.get('/:key', async (req, res) => {
  const photo = await storage.read(req.params.key);
  if (!photo) throw notFound('Photo not found');
  // Keys are random and never reused, so the browser may cache a photo for a year.
  res.set('Cache-Control', 'public, max-age=31536000, immutable');
  res.type(photo.contentType).send(photo.body);
});

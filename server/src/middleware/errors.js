// 404 for unknown API routes, and one place that turns every error into JSON.
import { HttpError } from '../lib/httpError.js';

export function notFoundHandler(req, res) {
  res.status(404).json({ error: `No route for ${req.method} ${req.path}` });
}

// Express recognises an error handler by its four arguments.
// eslint-disable-next-line no-unused-vars
export function errorHandler(err, req, res, next) {
  if (err instanceof HttpError) {
    return res.status(err.status).json({ error: err.message });
  }
  if (err.type === 'entity.too.large') {
    return res.status(413).json({ error: 'File is too large (max 5 MB)' });
  }
  if (err.type === 'entity.parse.failed') {
    return res.status(400).json({ error: 'Request body is not valid JSON' });
  }
  if (err.code === '23505') {
    // PostgreSQL unique_violation
    return res.status(409).json({ error: 'This already exists' });
  }
  if (err.code === '23514' || err.code === '22P02') {
    // check_violation / invalid_text_representation: a value the database rejects
    return res.status(400).json({ error: 'One of the values is not allowed' });
  }
  console.error(err);
  res.status(500).json({ error: 'Something went wrong on the server' });
}

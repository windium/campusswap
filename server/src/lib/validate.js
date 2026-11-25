// Small validation helpers. Each one returns a clean value or throws a 400 error.
import { badRequest } from './httpError.js';

export const CATEGORIES = [
  'Books & Notes',
  'Electronics',
  'Furniture',
  'Clothing & Lab Wear',
  'Dorm & Kitchen',
  'Sports & Hobby',
  'Other',
];
export const CONDITIONS = ['New', 'Like new', 'Good', 'Fair'];
export const STATUSES = ['active', 'reserved', 'sold'];

export function text(value, field, { min = 1, max = 1000 } = {}) {
  if (typeof value !== 'string') throw badRequest(`${field} is required`);
  const trimmed = value.trim();
  if (trimmed.length < min) throw badRequest(`${field} must be at least ${min} characters`);
  if (trimmed.length > max) throw badRequest(`${field} must be at most ${max} characters`);
  return trimmed;
}

export function optionalText(value, field, options) {
  if (value === undefined || value === null || value === '') return null;
  return text(value, field, options);
}

export function integer(value, field, { min, max } = {}) {
  const number = typeof value === 'string' && value.trim() !== '' ? Number(value) : value;
  if (!Number.isInteger(number)) throw badRequest(`${field} must be a whole number`);
  if (min !== undefined && number < min) throw badRequest(`${field} must be at least ${min}`);
  if (max !== undefined && number > max) throw badRequest(`${field} must be at most ${max}`);
  return number;
}

export function oneOf(value, field, allowed) {
  if (!allowed.includes(value)) {
    throw badRequest(`${field} must be one of: ${allowed.join(', ')}`);
  }
  return value;
}

export function id(value, field = 'id') {
  return integer(value, field, { min: 1 });
}

export function email(value) {
  const address = text(value, 'Email', { min: 6, max: 120 }).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(address)) throw badRequest('Email is not valid');
  if (!address.endsWith('.edu.tr')) throw badRequest('Please use your university email (ending in .edu.tr)');
  return address;
}

// Lists of uploaded photo keys: 1 to 4 strings, no duplicates.
export function photoKeys(value) {
  if (!Array.isArray(value) || value.length < 1 || value.length > 4) {
    throw badRequest('A listing needs 1 to 4 photos');
  }
  if (new Set(value).size !== value.length) throw badRequest('The same photo was added twice');
  return value.map((key) => text(key, 'Photo key', { max: 100 }));
}

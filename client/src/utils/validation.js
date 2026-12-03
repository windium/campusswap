export function checkLength(value, min, max) {
  const length = value.trim().length;
  if (length < min || length > max) return `Enter ${min} to ${max} characters.`;
}

export function checkEmail(value) {
  const email = value.trim().toLowerCase();
  if (email.length > 120 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || !email.endsWith('.edu.tr')) {
    return 'Enter a university email ending in .edu.tr.';
  }
}

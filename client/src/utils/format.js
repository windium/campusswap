const money = new Intl.NumberFormat('tr-TR');

export const formatPrice = (price) => (price === 0 ? 'Free' : `${money.format(price)} TL`);

export function formatDate(value) {
  return new Date(value).toLocaleDateString('en-GB', { day: 'numeric', month: 'short', year: 'numeric' });
}

// "14:05" for today, "12 Dec" for older messages.
export function formatMessageTime(value) {
  const date = new Date(value);
  const today = new Date();
  if (date.toDateString() === today.toDateString()) {
    return date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  }
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

export const STATUS_LABELS = { active: 'Active', reserved: 'Reserved', sold: 'Sold' };

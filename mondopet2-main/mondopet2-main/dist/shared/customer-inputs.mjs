export function normalizePhone(value) {
  if (typeof value !== 'string' || value.length > 30) return '';
  const compact = value.trim().replace(/[\s.()-]/g, '');
  const match = compact.match(/^(?:0|\+?84)([35789]\d{8})$/);
  return match ? `+84${match[1]}` : '';
}

export function normalizeCustomerName(value) {
  if (typeof value !== 'string') return '';
  const name = value.trim().replace(/\s+/g, ' ');
  return name.length <= 80 ? name : '';
}

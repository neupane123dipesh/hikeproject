import slugify from 'slugify';

export function makeSlug(value) {
  const base = slugify(String(value || ''), { lower: true, strict: true, trim: true });
  return base || 'trail';
}

export function uniqueSlug(value) {
  return `${makeSlug(value)}-${Date.now().toString(36)}`;
}

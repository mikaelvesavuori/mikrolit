/** Internal helpers for emitting CSS identifiers safely. Not part of the public API. */
export const sanitizePrefix = (prefix: string): string =>
  prefix.replace(/[^a-zA-Z0-9_-]/g, '') || 'mh';

export const sanitizeClassName = (name: string): string =>
  name.replace(/[^a-zA-Z0-9_-]/g, '-').replace(/^-+|-+$/g, '') || 'theme';

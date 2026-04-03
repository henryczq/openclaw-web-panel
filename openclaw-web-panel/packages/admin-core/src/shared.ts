export const DEFAULT_AGENT_ID = 'main';
export const DEFAULT_ACCOUNT_ID = 'default';
export const VALID_ID_RE = /^[a-z0-9][a-z0-9_-]{0,63}$/i;
export const INVALID_CHARS_RE = /[^a-z0-9_-]+/g;
export const LEADING_DASH_RE = /^-+/;
export const TRAILING_DASH_RE = /-+$/;

export function isPlainObject(value: unknown): value is Record<string, unknown> {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

export function sanitizeId(value: unknown): string {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  if (!trimmed) {
    return '';
  }

  if (VALID_ID_RE.test(trimmed)) {
    return trimmed.toLowerCase();
  }

  return trimmed
    .toLowerCase()
    .replace(INVALID_CHARS_RE, '-')
    .replace(LEADING_DASH_RE, '')
    .replace(TRAILING_DASH_RE, '')
    .slice(0, 64);
}

export function normalizeSafeId(value: unknown, fallback: string): string {
  return sanitizeId(value) || fallback;
}

export function normalizeOptionalSafeId(value: unknown): string | undefined {
  const sanitized = sanitizeId(value);
  return sanitized || undefined;
}

export function normalizeAgentId(value: unknown): string {
  return normalizeSafeId(value, DEFAULT_AGENT_ID);
}

export function normalizeAccountId(value: unknown): string {
  return normalizeSafeId(value, DEFAULT_ACCOUNT_ID);
}

export function normalizeOptionalAccountId(value: unknown): string | undefined {
  return normalizeOptionalSafeId(value);
}

export function normalizeChannelId(value: unknown): string {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  return trimmed ? normalizeSafeId(trimmed, '') : '';
}

export function quoteRemoteShellArg(value: string): string {
  return `'${String(value).replace(/'/g, `'\"'\"'`)}'`;
}

export function parseStringList(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value
      .map((item) => (typeof item === 'string' ? item.trim() : ''))
      .filter(Boolean);
  }

  if (typeof value === 'string') {
    return value
      .split(/\r?\n|,/)
      .map((item) => item.trim())
      .filter(Boolean);
  }

  return [];
}

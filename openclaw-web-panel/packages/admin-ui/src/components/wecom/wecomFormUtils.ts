export function trimToUndefined(value?: unknown) {
  const next = typeof value === 'string' ? value.trim() : String(value ?? '').trim();
  return next || undefined;
}

export function listToText(value?: unknown) {
  if (!Array.isArray(value)) {
    return '';
  }

  return value
    .map((entry) => String(entry ?? '').trim())
    .filter(Boolean)
    .join('\n');
}

export function textToList(value?: unknown) {
  if (typeof value !== 'string') {
    return [];
  }

  return value
    .split(/\r?\n|,/)
    .map((entry) => entry.trim())
    .filter(Boolean);
}

export function numberOrUndefined(value?: unknown) {
  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  const next = Number(value);
  return Number.isFinite(next) ? next : undefined;
}

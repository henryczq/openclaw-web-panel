import { DEFAULT_ACCOUNT_ID, isPlainObject, parseStringList } from './shared.js';

export { DEFAULT_ACCOUNT_ID };

export type ManagedFieldDescriptor = {
  strings: readonly string[];
  booleans: readonly string[];
  numbers: readonly string[];
  arrays: readonly string[];
  objects: Record<string, ManagedFieldDescriptor>;
};

export type MutableConfig = Record<string, unknown> & {
  channels?: Record<string, unknown>;
};

export function cloneValue<T>(value: T): T {
  if (Array.isArray(value)) {
    return value.map((item) => cloneValue(item)) as T;
  }

  if (isPlainObject(value)) {
    const next: Record<string, unknown> = {};
    for (const [key, item] of Object.entries(value)) {
      next[key] = cloneValue(item);
    }
    return next as T;
  }

  return value;
}

export function trimString(value: unknown): string {
  if (typeof value === 'number' && Number.isFinite(value)) {
    return String(value);
  }

  return typeof value === 'string' ? value.trim() : String(value ?? '').trim();
}

export function ensureChannelsObject(config: MutableConfig): Record<string, unknown> {
  if (!isPlainObject(config.channels)) {
    config.channels = {};
  }

  return config.channels;
}

export function cleanupChannelContainer(config: MutableConfig): void {
  if (isPlainObject(config.channels) && Object.keys(config.channels).length === 0) {
    delete config.channels;
  }
}

export function getNamedAccountIds(rawChannel: unknown): string[] {
  if (!isPlainObject(rawChannel) || !isPlainObject(rawChannel.accounts)) {
    return [];
  }

  return Object.keys(rawChannel.accounts)
    .map((accountId) => trimString(accountId))
    .filter((accountId) => accountId && accountId !== DEFAULT_ACCOUNT_ID)
    .sort((left, right) => left.localeCompare(right));
}

export function deepMerge(base: unknown, patch: unknown): Record<string, unknown> {
  const next = isPlainObject(base) ? { ...base } : {};
  if (!isPlainObject(patch)) {
    return next;
  }

  for (const [key, value] of Object.entries(patch)) {
    if (isPlainObject(value) && isPlainObject(next[key])) {
      next[key] = deepMerge(next[key], value);
    } else {
      next[key] = cloneValue(value);
    }
  }

  return next;
}

export function mergeDefined<T extends Record<string, unknown>>(target: T, patch: Record<string, unknown>): T {
  const next = { ...target };
  for (const [key, value] of Object.entries(patch)) {
    if (value !== undefined) {
      next[key as keyof T] = value as T[keyof T];
    }
  }

  return next;
}

export function applyDefaults(
  target: Record<string, unknown> | undefined,
  defaults: Record<string, unknown>,
): Record<string, unknown> {
  const next = isPlainObject(target) ? { ...target } : {};
  for (const [key, value] of Object.entries(defaults)) {
    if (next[key] === undefined) {
      next[key] = cloneValue(value);
    }
  }

  return next;
}

export function applyManagedFields(
  target: Record<string, unknown> | undefined,
  input: Record<string, unknown> | undefined,
  descriptor: ManagedFieldDescriptor,
): Record<string, unknown> {
  const next = isPlainObject(target) ? { ...target } : {};
  const source = isPlainObject(input) ? input : {};

  for (const key of descriptor.strings) {
    if (!Object.prototype.hasOwnProperty.call(source, key)) continue;
    const rawValue = source[key];
    if (rawValue === undefined) continue;
    if (rawValue === null) {
      delete next[key];
      continue;
    }

    const value = trimString(rawValue);
    if (value) {
      next[key] = value;
    } else {
      delete next[key];
    }
  }

  for (const key of descriptor.booleans) {
    if (!Object.prototype.hasOwnProperty.call(source, key)) continue;
    const rawValue = source[key];
    if (rawValue === undefined) continue;
    if (rawValue === null) {
      delete next[key];
      continue;
    }

    next[key] = Boolean(rawValue);
  }

  for (const key of descriptor.numbers) {
    if (!Object.prototype.hasOwnProperty.call(source, key)) continue;
    const rawValue = source[key];
    if (rawValue === undefined) continue;
    if (rawValue === null || rawValue === '') {
      delete next[key];
      continue;
    }

    const value = Number(rawValue);
    if (!Number.isFinite(value)) {
      throw new Error(`${key} must be a valid number`);
    }

    next[key] = value;
  }

  for (const key of descriptor.arrays) {
    if (!Object.prototype.hasOwnProperty.call(source, key)) continue;
    const rawValue = source[key];
    if (rawValue === undefined) continue;
    if (rawValue === null) {
      delete next[key];
      continue;
    }

    const values = parseStringList(rawValue);
    if (values.length > 0) {
      next[key] = values;
    } else {
      delete next[key];
    }
  }

  for (const [key, nestedDescriptor] of Object.entries(descriptor.objects)) {
    if (!Object.prototype.hasOwnProperty.call(source, key)) continue;
    const rawValue = source[key];
    if (rawValue === undefined) continue;
    if (rawValue === null) {
      delete next[key];
      continue;
    }

    const nestedTarget = isPlainObject(next[key]) ? (next[key] as Record<string, unknown>) : {};
    const nestedValue = applyManagedFields(
      nestedTarget,
      isPlainObject(rawValue) ? rawValue : {},
      nestedDescriptor,
    );

    if (Object.keys(nestedValue).length > 0) {
      next[key] = nestedValue;
    } else {
      delete next[key];
    }
  }

  return next;
}

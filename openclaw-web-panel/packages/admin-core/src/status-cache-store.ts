import fs from 'node:fs';
import path from 'node:path';
import type { CachedStateMeta } from '@openclaw-web-panel/admin-contract';
import { resolveCurrentConfigPath } from './config-path.js';

type CacheRecord<T = unknown> = {
  data?: T;
  refreshedAt?: string;
  expiresAt?: string;
  lastError?: string;
};

type CacheFileShape = {
  version: 1;
  resources: Record<string, CacheRecord>;
};

export type CachedResourceSnapshot<T> = {
  data?: T;
  meta: CachedStateMeta;
};

const EMPTY_CACHE_FILE: CacheFileShape = {
  version: 1,
  resources: {},
};

function readJsonFile(filePath: string): CacheFileShape {
  if (!fs.existsSync(filePath)) {
    return EMPTY_CACHE_FILE;
  }

  try {
    const raw = fs.readFileSync(filePath, 'utf-8').trim();
    if (!raw) {
      return EMPTY_CACHE_FILE;
    }

    const parsed = JSON.parse(raw) as Partial<CacheFileShape>;
    return {
      version: 1,
      resources: parsed.resources && typeof parsed.resources === 'object' ? parsed.resources : {},
    };
  } catch {
    return EMPTY_CACHE_FILE;
  }
}

function isExpired(expiresAt?: string): boolean {
  if (!expiresAt) {
    return true;
  }

  const expiresAtMs = Date.parse(expiresAt);
  return Number.isNaN(expiresAtMs) || expiresAtMs <= Date.now();
}

export class StatusCacheStore {
  private readonly refreshingResources = new Set<string>();

  constructor(private readonly resolveConfigPath = resolveCurrentConfigPath) {}

  getCachePath(): string {
    const configPath = this.resolveConfigPath();
    return path.join(path.dirname(configPath), 'openclaw-web-panel-cache.json');
  }

  getResourceSnapshot<T>(resource: string): CachedResourceSnapshot<T> {
    const file = readJsonFile(this.getCachePath());
    const record = file.resources[resource] as CacheRecord<T> | undefined;

    return {
      data: record?.data,
      meta: {
        resource,
        source: record?.data === undefined ? 'empty' : 'cache',
        refreshing: this.refreshingResources.has(resource),
        stale: isExpired(record?.expiresAt),
        refreshedAt: record?.refreshedAt,
        expiresAt: record?.expiresAt,
        lastError: record?.lastError,
      },
    };
  }

  saveResourceData<T>(resource: string, data: T, ttlMs: number, lastError = ''): CachedResourceSnapshot<T> {
    const filePath = this.getCachePath();
    const file = readJsonFile(filePath);
    const refreshedAt = new Date().toISOString();
    const expiresAt = new Date(Date.now() + ttlMs).toISOString();

    file.resources[resource] = {
      data,
      refreshedAt,
      expiresAt,
      lastError,
    };

    this.writeFile(filePath, file);
    return {
      data,
      meta: {
        resource,
        source: 'fresh',
        refreshing: this.refreshingResources.has(resource),
        stale: false,
        refreshedAt,
        expiresAt,
        lastError,
      },
    };
  }

  setResourceError(resource: string, errorMessage: string): CachedResourceSnapshot<unknown> {
    const filePath = this.getCachePath();
    const file = readJsonFile(filePath);
    const existing = file.resources[resource] || {};

    file.resources[resource] = {
      ...existing,
      lastError: errorMessage,
    };

    this.writeFile(filePath, file);
    return this.getResourceSnapshot(resource);
  }

  markResourceStale(resource: string): CachedResourceSnapshot<unknown> {
    const filePath = this.getCachePath();
    const file = readJsonFile(filePath);
    const existing = file.resources[resource];

    if (existing) {
      existing.expiresAt = new Date(0).toISOString();
      file.resources[resource] = existing;
      this.writeFile(filePath, file);
    }

    return this.getResourceSnapshot(resource);
  }

  setRefreshing(resource: string, refreshing: boolean): CachedResourceSnapshot<unknown> {
    if (refreshing) {
      this.refreshingResources.add(resource);
    } else {
      this.refreshingResources.delete(resource);
    }

    return this.getResourceSnapshot(resource);
  }

  private writeFile(filePath: string, file: CacheFileShape): void {
    const directoryPath = path.dirname(filePath);
    if (!fs.existsSync(directoryPath)) {
      fs.mkdirSync(directoryPath, { recursive: true });
    }

    fs.writeFileSync(filePath, `${JSON.stringify(file, null, 2)}\n`, 'utf-8');
  }
}

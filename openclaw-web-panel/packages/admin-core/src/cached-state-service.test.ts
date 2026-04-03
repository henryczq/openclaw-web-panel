import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { CachedStateService } from './cached-state-service.js';
import { StatusCacheStore } from './status-cache-store.js';

describe('CachedStateService', () => {
  let tempDir: string;
  let configPath: string;
  let store: StatusCacheStore;

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'cached-state-service-test-'));
    configPath = path.join(tempDir, 'openclaw.json');
    fs.writeFileSync(configPath, '{}\n', 'utf-8');
    store = new StatusCacheStore(() => configPath);
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
    vi.restoreAllMocks();
  });

  it('returns fresh state and writes it into the cache file', async () => {
    const service = new CachedStateService({
      resource: 'channel-plugins',
      ttlMs: 10_000,
      store,
      loadFresh: () => ({ plugins: [{ id: 'demo' }] }),
    });

    const result = await service.getState();
    const cachePath = store.getCachePath();

    expect(result.data).toEqual({ plugins: [{ id: 'demo' }] });
    expect(result.cache.source).toBe('fresh');
    expect(result.cache.stale).toBe(false);
    expect(fs.existsSync(cachePath)).toBe(true);
  });

  it('returns stale cached data immediately and refreshes in the background', async () => {
    store.saveResourceData('install-state', { status: 'old' }, -1);
    const loadFresh = vi.fn(async () => ({ status: 'new' }));
    const service = new CachedStateService({
      resource: 'install-state',
      ttlMs: 10_000,
      store,
      loadFresh,
    });

    const cached = await service.getState();
    expect(cached.data).toEqual({ status: 'old' });
    expect(cached.cache.source).toBe('cache');
    expect(cached.cache.stale).toBe(true);
    expect(cached.cache.refreshing).toBe(true);

    await vi.waitFor(() => {
      expect(loadFresh).toHaveBeenCalledTimes(1);
      expect(store.getResourceSnapshot<{ status: string }>('install-state').data).toEqual({ status: 'new' });
    });
  });
});

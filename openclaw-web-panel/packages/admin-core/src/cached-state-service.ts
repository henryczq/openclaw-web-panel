import type { CachedStateMeta } from '@openclaw-web-panel/admin-contract';
import { StatusCacheStore } from './status-cache-store.js';

export type CachedStateResult<T> = {
  data: T;
  cache: CachedStateMeta;
};

type CachedStateServiceOptions<T> = {
  resource: string;
  ttlMs: number;
  store?: StatusCacheStore;
  loadFresh: () => Promise<T> | T;
};

export class CachedStateService<T> {
  private readonly refreshTasks = new Map<string, Promise<CachedStateResult<T>>>();

  private readonly store: StatusCacheStore;

  constructor(private readonly options: CachedStateServiceOptions<T>) {
    this.store = options.store || new StatusCacheStore();
  }

  async getState(): Promise<CachedStateResult<T>> {
    const snapshot = this.store.getResourceSnapshot<T>(this.options.resource);
    if (snapshot.data !== undefined && !snapshot.meta.stale) {
      return { data: snapshot.data, cache: snapshot.meta };
    }

    if (snapshot.data !== undefined) {
      void this.refreshInBackground();
      return {
        data: snapshot.data,
        cache: {
          ...this.store.getResourceSnapshot<T>(this.options.resource).meta,
          source: 'cache',
          stale: true,
          refreshing: true,
        },
      };
    }

    return this.refreshNow();
  }

  async refreshNow(force = false): Promise<CachedStateResult<T>> {
    const existingTask = this.refreshTasks.get(this.options.resource);
    if (existingTask && !force) {
      return existingTask;
    }

    const task = this.runRefresh();
    this.refreshTasks.set(this.options.resource, task);

    try {
      return await task;
    } finally {
      if (this.refreshTasks.get(this.options.resource) === task) {
        this.refreshTasks.delete(this.options.resource);
      }
    }
  }

  async refreshInBackground(force = false): Promise<void> {
    try {
      await this.refreshNow(force);
    } catch {
      // Keep serving the last cached snapshot.
    }
  }

  saveFreshState(data: T): CachedStateResult<T> {
    const snapshot = this.store.saveResourceData(this.options.resource, data, this.options.ttlMs);
    return {
      data,
      cache: snapshot.meta,
    };
  }

  markStale(): void {
    this.store.markResourceStale(this.options.resource);
  }

  private async runRefresh(): Promise<CachedStateResult<T>> {
    this.store.setRefreshing(this.options.resource, true);

    try {
      const data = await this.options.loadFresh();
      const snapshot = this.saveFreshState(data);
      return {
        data: snapshot.data,
        cache: {
          ...snapshot.cache,
          refreshing: false,
        },
      };
    } catch (error) {
      const message = error instanceof Error ? error.message : String(error || 'Refresh failed');
      this.store.setResourceError(this.options.resource, message);
      throw error;
    } finally {
      this.store.setRefreshing(this.options.resource, false);
    }
  }
}

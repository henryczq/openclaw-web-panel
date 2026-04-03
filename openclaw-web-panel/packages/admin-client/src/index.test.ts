import { beforeEach, describe, expect, it, vi } from 'vitest';
import { AdminApiError, HttpAdminClient } from './index.js';

describe('HttpAdminClient error handling', () => {
  beforeEach(() => {
    vi.restoreAllMocks();
  });

  it('throws AdminApiError with structured server error info', async () => {
    vi.stubGlobal('fetch', vi.fn().mockResolvedValue({
      ok: false,
      status: 422,
      json: async () => ({
        success: false,
        error: 'Missing package name',
        errorInfo: {
          code: 'CHANNEL_PLUGIN_PACKAGE_REQUIRED',
          message: 'Missing package name',
          hints: ['Pass packageName in the request body'],
          details: { field: 'packageName' },
          status: 422,
        },
      }),
    }));

    const client = new HttpAdminClient('/api');

    await expect(client.installChannelPlugin('')).rejects.toMatchObject({
      name: 'AdminApiError',
      message: 'Missing package name',
      status: 422,
      code: 'CHANNEL_PLUGIN_PACKAGE_REQUIRED',
      hints: ['Pass packageName in the request body'],
      details: { field: 'packageName' },
    });
  });
});

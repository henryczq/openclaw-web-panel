import { describe, expect, it } from 'vitest';
import { AdminHttpError, fail } from './http.js';

describe('http fail', () => {
  it('serializes structured AdminHttpError payloads', () => {
    const response = {
      statusCode: 200,
      payload: undefined as unknown,
      status(code: number) {
        this.statusCode = code;
        return this;
      },
      json(payload: unknown) {
        this.payload = payload;
        return this;
      },
    };

    fail(response as never, new AdminHttpError('Missing package name', {
      status: 422,
      code: 'CHANNEL_PLUGIN_PACKAGE_REQUIRED',
      hints: ['Pass packageName in the request body'],
      details: { field: 'packageName' },
    }));

    expect(response.statusCode).toBe(422);
    expect(response.payload).toEqual({
      success: false,
      error: 'Missing package name',
      message: 'Missing package name',
      errorInfo: {
        code: 'CHANNEL_PLUGIN_PACKAGE_REQUIRED',
        message: 'Missing package name',
        hints: ['Pass packageName in the request body'],
        details: { field: 'packageName' },
        status: 422,
      },
    });
  });
});

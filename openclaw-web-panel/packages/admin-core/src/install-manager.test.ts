import { describe, expect, it } from 'vitest';
import type { CommandRunResult } from './command-runner.js';
import { parseGatewayStatusResult } from './install-manager.js';

function createCommandResult(stdoutPayload: unknown): CommandRunResult {
  return {
    success: true,
    code: 0,
    stdout: JSON.stringify(stdoutPayload),
    stderr: '',
  };
}

describe('parseGatewayStatusResult', () => {
  it('treats a registered Windows service as installed but not running when rpc probe fails', () => {
    const result = parseGatewayStatusResult(createCommandResult({
      service: {
        label: 'Scheduled Task',
        loaded: true,
        loadedText: 'registered',
        notLoadedText: 'missing',
      },
      gateway: {
        port: 18789,
      },
      rpc: {
        ok: false,
      },
    }));

    expect(result.installed).toBe(true);
    expect(result.running).toBe(false);
    expect(result.detail).toBe('registered');
  });

  it('marks gateway as running when rpc probe succeeds', () => {
    const result = parseGatewayStatusResult(createCommandResult({
      service: {
        label: 'Scheduled Task',
        loaded: true,
        loadedText: 'registered',
        notLoadedText: 'missing',
      },
      gateway: {
        port: 18789,
        runtimeVersion: '2026.3.8',
      },
      rpc: {
        ok: true,
        url: 'http://127.0.0.1:18789',
      },
    }));

    expect(result.installed).toBe(true);
    expect(result.running).toBe(true);
    expect(result.runtimeVersion).toBe('2026.3.8');
  });
});

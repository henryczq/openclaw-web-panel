import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { ConfigStore } from './config-store.js';

const commandRunnerMocks = vi.hoisted(() => ({
  runCommand: vi.fn(),
  extractJsonPayload: vi.fn(),
}));

vi.mock('./command-runner.js', () => ({
  runCommand: commandRunnerMocks.runCommand,
  extractJsonPayload: commandRunnerMocks.extractJsonPayload,
}));

import { PluginManager } from './plugin-manager.js';

function createConfigStoreMock(): ConfigStore {
  return {
    readParsed: vi.fn().mockReturnValue({}),
    getConfigPath: vi.fn().mockReturnValue('test-config.json5'),
    createBackup: vi.fn(),
    saveParsed: vi.fn(),
  } as unknown as ConfigStore;
}

describe('PluginManager uninstall', () => {
  beforeEach(() => {
    commandRunnerMocks.runCommand.mockReset();
    commandRunnerMocks.extractJsonPayload.mockReset();
  });

  it('uses --force for non-interactive uninstall', async () => {
    const configStore = createConfigStoreMock();
    const manager = new PluginManager(configStore);

    commandRunnerMocks.runCommand
      .mockResolvedValueOnce({
        success: true,
        code: 0,
        stdout: '{"plugins":[{"id":"dingtalk-connector","name":"DingTalk","enabled":true,"status":"loaded","origin":"filesystem"}]}',
        stderr: '',
      })
      .mockResolvedValueOnce({
        success: true,
        code: 0,
        stdout: 'ok',
        stderr: '',
      })
      .mockResolvedValueOnce({
        success: true,
        code: 0,
        stdout: '{"plugins":[]}',
        stderr: '',
      });
    commandRunnerMocks.extractJsonPayload
      .mockReturnValueOnce({
        plugins: [
          {
            id: 'dingtalk-connector',
            name: 'DingTalk',
            enabled: true,
            status: 'loaded',
            origin: 'filesystem',
          },
        ],
      })
      .mockReturnValueOnce({ plugins: [] });

    await manager.uninstall('dingtalk-connector');

    expect(commandRunnerMocks.runCommand).toHaveBeenCalledWith(
      'openclaw',
      ['plugins', 'uninstall', 'dingtalk-connector', '--force'],
      { timeoutMs: 30000 },
    );
    expect(commandRunnerMocks.runCommand).toHaveBeenCalledTimes(3);
  });

  it('throws when CLI uninstall fails instead of silently reporting success', async () => {
    const configStore = createConfigStoreMock();
    const manager = new PluginManager(configStore);

    commandRunnerMocks.runCommand.mockResolvedValue({
      success: false,
      code: 1,
      stdout: '',
      stderr: 'Plugin "acpx" is not managed by plugins config/install records and cannot be uninstalled.',
      error: 'Plugin "acpx" is not managed by plugins config/install records and cannot be uninstalled.',
    });

    await expect(manager.uninstall('acpx')).rejects.toThrow('cannot be uninstalled');
    expect(configStore.createBackup).not.toHaveBeenCalled();
    expect(configStore.saveParsed).not.toHaveBeenCalled();
  });

  it('throws a clear error when trying to uninstall a bundled plugin', async () => {
    const configStore = createConfigStoreMock();
    const manager = new PluginManager(configStore);

    commandRunnerMocks.runCommand.mockResolvedValue({
      success: true,
      code: 0,
      stdout: '{"plugins":[{"id":"feishu","name":"Feishu","enabled":true,"status":"loaded","source":"C:\\\\OpenClaw\\\\extensions\\\\feishu\\\\index.ts","origin":"bundled"}]}',
      stderr: '',
    });
    commandRunnerMocks.extractJsonPayload.mockReturnValue({
      plugins: [
        {
          id: 'feishu',
          name: 'Feishu',
          enabled: true,
          status: 'loaded',
          source: 'C:\\OpenClaw\\extensions\\feishu\\index.ts',
          origin: 'bundled',
        },
      ],
    });

    await expect(manager.uninstall('feishu')).rejects.toThrow('bundled with OpenClaw');
    expect(commandRunnerMocks.runCommand).toHaveBeenCalledTimes(1);
  });

  it('removes matching channel config keys during manual cleanup', () => {
    const configStore = createConfigStoreMock();
    vi.mocked(configStore.readParsed).mockReturnValue({
      channels: {
        'wecom-app': { enabled: true, corpId: 'corp-id' },
        telegram: { enabled: true },
      },
      plugins: {
        entries: {},
      },
    });
    const manager = new PluginManager(configStore);

    const result = manager.cleanupChannelConfigKeys(['wecom-app', 'missing']);

    expect(result.removedKeys).toEqual(['wecom-app']);
    expect(configStore.createBackup).toHaveBeenCalledTimes(1);
    expect(configStore.saveParsed).toHaveBeenCalledWith({
      channels: {
        telegram: { enabled: true },
      },
      plugins: {
        entries: {},
      },
    });
  });
});

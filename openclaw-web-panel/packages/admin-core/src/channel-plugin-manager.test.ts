import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { PluginRecord, PluginState } from '@openclaw-web-panel/admin-contract';

const commandRunnerMocks = vi.hoisted(() => ({
  runCommand: vi.fn(),
}));

const streamRunnerMocks = vi.hoisted(() => ({
  runStreamingCommand: vi.fn(),
}));

vi.mock('./command-runner.js', () => ({
  runCommand: commandRunnerMocks.runCommand,
}));

vi.mock('./stream-command-runner.js', () => ({
  runStreamingCommand: streamRunnerMocks.runStreamingCommand,
}));

import { ChannelPluginManager } from './channel-plugin-manager.js';

function buildPluginState(plugins: PluginRecord[]): PluginState {
  return {
    configPath: 'test-config.json5',
    pluginsDir: 'test-plugins',
    customPluginsDirs: [],
    sourceMode: 'cli',
    warnings: [],
    plugins,
    stats: {
      total: plugins.length,
      loaded: plugins.filter((plugin) => plugin.status === 'loaded').length,
      disabled: plugins.filter((plugin) => plugin.status === 'disabled').length,
      error: plugins.filter((plugin) => plugin.status === 'error').length,
      configuredOnly: plugins.filter((plugin) => plugin.status === 'configured').length,
      uninstalled: plugins.filter((plugin) => plugin.status === 'uninstalled').length,
    },
  };
}

function createFeishuPluginManagerMock() {
  return {
    list: vi.fn().mockResolvedValue(buildPluginState([
      {
        pluginId: 'openclaw-lark',
        name: '@larksuite/openclaw-lark',
        version: '2026.3.12',
        status: 'loaded',
        enabled: true,
        installed: true,
        origin: 'filesystem',
        installSpec: '@larksuite/openclaw-lark',
      },
    ])),
    update: vi.fn(),
  };
}

describe('ChannelPluginManager', () => {
  beforeEach(() => {
    commandRunnerMocks.runCommand.mockReset();
    streamRunnerMocks.runStreamingCommand.mockReset();
  });

  it('does not match unrelated installed plugins to a channel plugin', async () => {
    const pluginManager = {
      list: vi.fn().mockResolvedValue(buildPluginState([
        {
          pluginId: 'acpx',
          name: 'ACPX Runtime',
          status: 'disabled',
          enabled: false,
          installed: true,
          source: 'bundled',
          origin: 'bundled',
        },
      ])),
    };

    const manager = new ChannelPluginManager(pluginManager as never);
    const state = await manager.getState();
    const dingtalk = state.plugins.find((item) => item.plugin.id === 'dingtalk');

    expect(dingtalk).toBeDefined();
    expect(dingtalk?.status.installed).toBe(false);
    expect(dingtalk?.status.pluginId).toBeUndefined();
    expect(dingtalk?.enabled).toBe(false);
  });

  it('still matches the real dingtalk plugin when plugin id matches', async () => {
    const pluginManager = {
      list: vi.fn().mockResolvedValue(buildPluginState([
        {
          pluginId: 'dingtalk-connector',
          name: 'DingTalk Connector',
          status: 'loaded',
          enabled: true,
          installed: true,
          source: 'git',
          origin: 'global',
        },
      ])),
    };

    const manager = new ChannelPluginManager(pluginManager as never);
    const state = await manager.getState();
    const dingtalk = state.plugins.find((item) => item.plugin.id === 'dingtalk');

    expect(dingtalk?.status.installed).toBe(true);
    expect(dingtalk?.status.pluginId).toBe('dingtalk-connector');
    expect(dingtalk?.enabled).toBe(true);
  });

  it('prefers the installed plugin over a configured-only channel entry', async () => {
    const pluginManager = {
      list: vi.fn().mockResolvedValue(buildPluginState([
        {
          pluginId: 'feishu',
          name: 'feishu',
          status: 'configured',
          enabled: false,
          installed: false,
          origin: 'config',
        },
        {
          pluginId: 'openclaw-lark',
          name: '@larksuite/openclaw-lark',
          version: '2026.3.12',
          status: 'loaded',
          enabled: true,
          installed: true,
          origin: 'filesystem',
          installSpec: '@larksuite/openclaw-lark',
          installPath: 'C:\\Users\\Administrator\\.openclaw\\extensions\\openclaw-lark',
        },
      ])),
    };

    const manager = new ChannelPluginManager(pluginManager as never);
    const state = await manager.getState();
    const feishu = state.plugins.find((item) => item.plugin.id === 'feishu');

    expect(feishu).toBeDefined();
    expect(feishu?.status.installed).toBe(true);
    expect(feishu?.status.pluginId).toBe('openclaw-lark');
    expect(feishu?.status.state).toBe('loaded');
    expect(feishu?.status.version).toBe('2026.3.12');
    expect(feishu?.enabled).toBe(true);
  });

  it('installs the Feishu updater globally before running update', async () => {
    const pluginManager = createFeishuPluginManagerMock();
    commandRunnerMocks.runCommand.mockResolvedValueOnce({
      success: true,
      code: 0,
      stdout: '"2026.3.12"',
      stderr: '',
    });
    streamRunnerMocks.runStreamingCommand
      .mockResolvedValueOnce({
        success: true,
        code: 0,
        stdout: 'installed tools',
        stderr: '',
      })
      .mockResolvedValueOnce({
        success: true,
        code: 0,
        stdout: 'update complete',
        stderr: '',
      });

    const manager = new ChannelPluginManager(pluginManager as never);
    const result = await manager.updatePlugin('feishu');

    expect(streamRunnerMocks.runStreamingCommand).toHaveBeenCalledWith(
      'npm',
      ['install', '-g', '@larksuite/openclaw-lark-tools'],
      expect.objectContaining({ timeoutMs: 300000 }),
    );
    expect(streamRunnerMocks.runStreamingCommand).toHaveBeenCalledWith(
      'feishu-plugin-onboard',
      ['update'],
      expect.objectContaining({ timeoutMs: 600000 }),
    );
    expect(result.success).toBe(true);
    expect(result.stdout).toContain('update complete');
  });

  it('fails when the global updater install step fails', async () => {
    const pluginManager = createFeishuPluginManagerMock();
    commandRunnerMocks.runCommand.mockResolvedValueOnce({
      success: true,
      code: 0,
      stdout: '"2026.3.12"',
      stderr: '',
    });
    streamRunnerMocks.runStreamingCommand
      .mockResolvedValueOnce({
        success: false,
        code: 1,
        stdout: '',
        stderr: 'npm install failed',
      });

    const manager = new ChannelPluginManager(pluginManager as never);
    const result = await manager.updatePlugin('feishu');

    expect(streamRunnerMocks.runStreamingCommand).toHaveBeenCalledWith(
      'npm',
      ['install', '-g', '@larksuite/openclaw-lark-tools'],
      expect.objectContaining({ timeoutMs: 300000 }),
    );
    expect(result.success).toBe(false);
    expect(result.message).toContain('npm install failed');
  });

  it('cleans related channel config keys during force cleanup', async () => {
    const pluginManager = {
      list: vi.fn().mockResolvedValue(buildPluginState([
        {
          pluginId: 'wecom-app',
          name: 'WeCom App',
          status: 'configured',
          enabled: false,
          installed: false,
          origin: 'config',
        },
      ])),
      forceCleanup: vi.fn().mockResolvedValue({
        state: buildPluginState([]),
        message: 'Plugin force cleaned: wecom-app',
        stdout: 'Removed local plugin files',
      }),
      cleanupChannelConfigKeys: vi.fn().mockReturnValue({
        removedKeys: ['wecom-app'],
      }),
    };

    const manager = new ChannelPluginManager(pluginManager as never);
    const result = await manager.cleanupPlugin('wecom-app');

    expect(pluginManager.forceCleanup).toHaveBeenCalledWith('wecom-app');
    expect(pluginManager.cleanupChannelConfigKeys).toHaveBeenCalledWith(['wecom-app']);
    expect(result.success).toBe(true);
    expect(result.message).toContain('清除了残留配置');
    expect(result.stdout).toContain('channels.wecom-app');
  });
});

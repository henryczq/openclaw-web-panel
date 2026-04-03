import { afterEach, beforeEach, describe, expect, it } from 'vitest';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { ConfigStore } from './config-store.js';
import { FeishuManager } from './feishu-manager.js';
import { FeishuOnboardAdapter } from './feishu-onboard-adapter.js';

describe('FeishuManager', () => {
  let tempDir: string;
  let configPath: string;

  function createStore() {
    return new ConfigStore(() => configPath);
  }

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'feishu-manager-test-'));
    configPath = path.join(tempDir, 'config.json5');
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('stores the default account only under channels.feishu.accounts.default', () => {
    const manager = new FeishuManager(createStore());

    const state = manager.saveAccount('default', {
      appId: 'cli_default',
      appSecret: 'secret_default',
      enabled: true,
    });

    const parsed = createStore().readParsed<Record<string, any>>();
    expect(state.defaultAccount?.configured).toBe(true);
    expect(state.accounts).toEqual([]);
    expect(parsed.channels.feishu.accounts.default.appId).toBe('cli_default');
    expect(parsed.channels.feishu.accounts.default.appSecret).toBe('secret_default');
    expect(parsed.channels.feishu.appId).toBeUndefined();
    expect(parsed.channels.feishu.appSecret).toBeUndefined();
  });

  it('stores default group overrides under channels.feishu.accounts.default.groups', () => {
    const manager = new FeishuManager(createStore());

    manager.saveAccount('default', {
      appId: 'cli_default',
      appSecret: 'secret_default',
    });
    manager.saveGroup('default', '*', {
      enabled: true,
      groupPolicy: 'allowlist',
    });

    const parsed = createStore().readParsed<Record<string, any>>();
    expect(parsed.channels.feishu.accounts.default.groups['*']).toEqual({
      enabled: true,
      groupPolicy: 'allowlist',
    });
    expect(parsed.channels.feishu.groups).toBeUndefined();
  });

  it('treats legacy top-level default credentials as the active default account', () => {
    createStore().saveParsed({
      channels: {
        feishu: {
          appId: 'legacy_app',
          appSecret: 'legacy_secret',
        },
      },
    });

    const manager = new FeishuManager(createStore());
    const state = manager.getSettings();

    expect(state.defaultAccount?.configured).toBe(true);
    expect(state.defaultAccount?.appId).toBe('legacy_app');
    expect(state.defaultAccount?.appSecret).toBe('legacy_secret');
    expect(state.accounts).toEqual([]);
  });
});

describe('FeishuOnboardAdapter', () => {
  let tempDir: string;
  let configPath: string;

  function createStore() {
    return new ConfigStore(() => configPath);
  }

  beforeEach(() => {
    tempDir = fs.mkdtempSync(path.join(os.tmpdir(), 'feishu-onboard-test-'));
    configPath = path.join(tempDir, 'config.json5');
  });

  afterEach(() => {
    fs.rmSync(tempDir, { recursive: true, force: true });
  });

  it('writes scanned default account credentials to channels.feishu.accounts.default', async () => {
    const adapter = new FeishuOnboardAdapter(createStore(), {
      defaultInstallPlugin: false,
      defaultRestartGateway: false,
      defaultDisableBundledFeishu: false,
    });

    const result = await adapter.applySessionResult(
      {
        appId: 'scan_app',
        appSecret: 'scan_secret',
        domain: 'feishu',
      },
      {
        accountId: 'default',
        installPlugin: false,
        restartGateway: false,
        disableBundledFeishu: false,
      },
    );

    const parsed = createStore().readParsed<Record<string, any>>();
    expect(result.pluginInstalled).toBe(false);
    expect(parsed.channels.feishu.accounts.default.appId).toBe('scan_app');
    expect(parsed.channels.feishu.accounts.default.appSecret).toBe('scan_secret');
    expect(parsed.channels.feishu.appId).toBeUndefined();
    expect(parsed.channels.feishu.appSecret).toBeUndefined();
  });
});

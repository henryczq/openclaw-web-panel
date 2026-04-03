import test from 'node:test';
import assert from 'node:assert/strict';
import path from 'node:path';

import {
  buildChannelStatusRecord,
  getChannelEntryDetail,
  getChannelEntryExample,
  getChannelPluginRegistry,
  getChannelPluginRegistryPath,
  getChannelExamplesPath,
  resolveChannelEntry,
} from './index.js';

test('catalog reads registry and examples from shared channel-data package', () => {
  const registryPath = getChannelPluginRegistryPath();
  const examplesPath = getChannelExamplesPath();

  assert.equal(path.basename(registryPath), 'channel-plugins.registry.json');
  assert.equal(path.basename(examplesPath), 'channel-examples.json');
  assert.match(registryPath, /openclaw-china-definitions/);
  assert.match(examplesPath, /openclaw-china-definitions/);

  const registry = getChannelPluginRegistry();
  assert.ok(registry.length > 0);
});

test('catalog resolves feishu entry from shared detail/example definitions', () => {
  const entry = resolveChannelEntry('feishu');
  const detail = getChannelEntryDetail(entry);
  const example = getChannelEntryExample(entry);

  assert.equal(entry.id, 'feishu');
  assert.ok(detail.name.length > 0);
  assert.ok(Array.isArray(example.queryCommands));
  assert.ok(example.queryCommands.length > 0);
});

test('catalog can build shared channel status record from plugin/config payloads', () => {
  const entry = resolveChannelEntry('feishu');
  const record = buildChannelStatusRecord(
    entry,
    [
      {
        id: 'feishu',
        name: '@openclaw/feishu',
        enabled: true,
        status: 'loaded',
        version: '1.2.3',
        source: 'npm',
        origin: 'registry',
        channelIds: ['feishu'],
      },
    ],
    {
      feishu: {
        enabled: true,
        accounts: {
          secondary: {},
        },
      },
    },
  );

  assert.equal(record.id, 'feishu');
  assert.equal(record.installed, true);
  assert.equal(record.pluginStatus, 'loaded');
  assert.equal(record.channelEnabled, true);
  assert.equal(record.accountCount, 1);
  assert.equal(record.version, '1.2.3');
});

test('catalog reads Feishu default account status from accounts.default', () => {
  const entry = resolveChannelEntry('feishu');
  const record = buildChannelStatusRecord(
    entry,
    [],
    {
      feishu: {
        accounts: {
          default: {
            enabled: true,
            groups: {
              '*': { enabled: true },
            },
          },
          work: {},
        },
      },
    },
  );

  assert.equal(record.channelEnabled, true);
  assert.equal(record.accountCount, 2);
  assert.equal(record.groupCount, 1);
});

import {
  getChannelCommandSet,
  getChannelConfigKeys,
  getChannelDisplayName,
  getChannelEntryDetail,
  getChannelEntryExample,
  getChannelPluginRegistry,
  getChannelSummary,
  primaryPluginId,
  resolveChannelEntry,
  uniqueStrings,
} from '@openclaw/china-registry';
import { parseOptions, printJson, printLine } from './cli-runtime.js';
import {
  buildStatusRecord,
  formatNullableBoolean,
  formatStatusLine,
  loadChannelsConfig,
  loadPluginsPayload,
} from './status-runtime.js';

export function handleList(argv) {
  const { options } = parseOptions(argv, { boolean: ['--json'] });
  const rows = getChannelPluginRegistry().map((entry) => {
    const example = getChannelEntryExample(entry);
    return {
      id: entry.id,
      displayName: getChannelDisplayName(entry),
      packageName: entry.packageName,
      primaryPluginId: primaryPluginId(entry),
      spokenAliases: example.spokenAliases || [],
    };
  });

  if (options.json) {
    printJson(rows);
    return;
  }

  for (const row of rows) {
    printLine(`${row.displayName} (${row.id})`);
    printLine(`  package: ${row.packageName}`);
    printLine(`  pluginId: ${row.primaryPluginId}`);
    if (row.spokenAliases.length > 0) {
      printLine(`  aliases: ${row.spokenAliases.join(' / ')}`);
    }
  }
}

export function handleStatus(argv) {
  const { positionals, options } = parseOptions(argv, { boolean: ['--json'] });
  const pluginsPayload = loadPluginsPayload();
  const channelsConfig = loadChannelsConfig();
  const pluginList = Array.isArray(pluginsPayload.plugins) ? pluginsPayload.plugins : [];
  const registry = getChannelPluginRegistry();
  const targets = positionals[0] ? [resolveChannelEntry(positionals[0])] : registry;
  const records = targets.map((entry) => buildStatusRecord(entry, pluginList, channelsConfig));

  if (options.json) {
    printJson(records.length === 1 ? records[0] : records);
    return;
  }

  if (records.length === 1) {
    const record = records[0];
    printLine(`${record.displayName} (${record.id})`);
    printLine(`- 插件包: ${record.packageName}`);
    printLine(`- 主插件 ID: ${record.primaryPluginId}`);
    printLine(`- 安装状态: ${record.installed ? '已安装' : '未安装'}`);
    printLine(`- 插件状态: ${record.pluginStatus}`);
    printLine(`- 插件启用: ${record.pluginEnabled ? 'true' : 'false'}`);
    printLine(`- 配置存在: ${record.configPresent ? 'true' : 'false'}`);
    printLine(`- 渠道 enabled: ${formatNullableBoolean(record.channelEnabled)}`);
    printLine(`- 版本: ${record.version || '-'}`);
    let sourceText = record.origin || '-';
    if (record.source) {
      sourceText += ` | ${record.source}`;
    }
    printLine(`- 来源: ${sourceText}`);
    printLine(`- 命名账号数: ${record.accountCount}`);
    if (record.groupCount > 0) {
      printLine(`- 群规则数: ${record.groupCount}`);
    }
    if (record.summary) {
      printLine(`- 说明: ${record.summary}`);
    }
    printLine(`- 安装命令: ${record.installCommand}`);
    printLine(`- 升级命令: ${record.updateCommand}`);
    printLine(`- 卸载命令: ${record.uninstallCommand}`);
    return;
  }

  for (const record of records) {
    printLine(`- ${formatStatusLine(record)}`);
  }
}

export function handleDocs(argv) {
  const { positionals, options } = parseOptions(argv, { boolean: ['--json'] });
  const entry = resolveChannelEntry(positionals[0]);
  const detail = getChannelEntryDetail(entry);
  const example = getChannelEntryExample(entry);
  const commands = getChannelCommandSet(entry);

  const payload = {
    id: entry.id,
    displayName: getChannelDisplayName(entry),
    packageName: entry.packageName,
    primaryPluginId: primaryPluginId(entry),
    installCommand: commands.installCommand,
    updateCommand: commands.updateCommand,
    uninstallCommand: commands.uninstallCommand,
    summary: getChannelSummary(entry),
    configKeys: getChannelConfigKeys(entry),
    features: detail.features || [],
    fields: detail.fields || [],
    usageNotes: uniqueStrings([...(detail.usageNotes || []), ...(example.notes || [])]),
    queryCommands: example.queryCommands || [],
    setCommands: example.setCommands || [],
    accountCommands: example.accountCommands || [],
    unsetCommands: example.unsetCommands || [],
  };

  if (options.json) {
    printJson(payload);
    return;
  }

  printLine(`${payload.displayName} (${payload.id})`);
  printLine(`- 插件包: ${payload.packageName}`);
  printLine(`- 主插件 ID: ${payload.primaryPluginId}`);
  printLine(`- 安装命令: ${payload.installCommand}`);
  printLine(`- 升级命令: ${payload.updateCommand}`);
  printLine(`- 卸载命令: ${payload.uninstallCommand}`);
  if (payload.summary) {
    printLine(`- 说明: ${payload.summary}`);
  }
  printLine(`- 配置根路径: ${payload.configKeys.join(' / ')}`);

  if (payload.features.length > 0) {
    printLine('功能特点:');
    for (const feature of payload.features) {
      printLine(`- ${feature}`);
    }
  }

  if (payload.fields.length > 0) {
    printLine('关键字段:');
    for (const field of payload.fields) {
      printLine(`- ${field.key} (${field.label}): ${field.description}`);
    }
  }

  if (payload.queryCommands.length > 0) {
    printLine('查询示例:');
    for (const command of payload.queryCommands) {
      printLine(`- ${command}`);
    }
  }

  if (payload.setCommands.length > 0) {
    printLine('常用配置示例:');
    for (const command of payload.setCommands) {
      printLine(`- ${command}`);
    }
  }

  if (payload.accountCommands.length > 0) {
    printLine('多账号示例:');
    for (const command of payload.accountCommands) {
      printLine(`- ${command}`);
    }
  }

  if (payload.unsetCommands.length > 0) {
    printLine('删除示例:');
    for (const command of payload.unsetCommands) {
      printLine(`- ${command}`);
    }
  }

  if (payload.usageNotes.length > 0) {
    printLine('使用提醒:');
    for (const note of payload.usageNotes) {
      printLine(`- ${note}`);
    }
  }
}

export function handleExamples(argv) {
  const { positionals, options } = parseOptions(argv, { boolean: ['--json'] });
  const entry = resolveChannelEntry(positionals[0]);
  const example = getChannelEntryExample(entry);
  const payload = {
    id: entry.id,
    displayName: getChannelDisplayName(entry),
    queryCommands: example.queryCommands || [],
    setCommands: example.setCommands || [],
    accountCommands: example.accountCommands || [],
    unsetCommands: example.unsetCommands || [],
    notes: example.notes || [],
  };

  if (options.json) {
    printJson(payload);
    return;
  }

  printLine(`${payload.displayName} (${payload.id}) 示例`);
  if (payload.queryCommands.length > 0) {
    printLine('查询:');
    for (const command of payload.queryCommands) {
      printLine(`- ${command}`);
    }
  }
  if (payload.setCommands.length > 0) {
    printLine('配置:');
    for (const command of payload.setCommands) {
      printLine(`- ${command}`);
    }
  }
  if (payload.accountCommands.length > 0) {
    printLine('多账号:');
    for (const command of payload.accountCommands) {
      printLine(`- ${command}`);
    }
  }
  if (payload.unsetCommands.length > 0) {
    printLine('删除:');
    for (const command of payload.unsetCommands) {
      printLine(`- ${command}`);
    }
  }
  if (payload.notes.length > 0) {
    printLine('备注:');
    for (const note of payload.notes) {
      printLine(`- ${note}`);
    }
  }
}

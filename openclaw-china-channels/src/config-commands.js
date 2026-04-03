import { primaryChannelKey, resolveChannelEntry } from '@openclaw/china-registry';
import {
  buildConfigPath,
  extractJsonPayload,
  parseOptions,
  printCommandResult,
  printJson,
  printLine,
  runCommand,
} from './cli-runtime.js';

export function handleConfigGet(argv) {
  const { positionals, options } = parseOptions(argv, {
    boolean: ['--json'],
    string: ['--account', '--group'],
  });
  const entry = resolveChannelEntry(positionals[0]);
  const fieldPath = positionals[1];
  const configPath = buildConfigPath(entry, fieldPath, options, primaryChannelKey);
  const result = runCommand('openclaw', ['config', 'get', configPath, '--json']);

  if (!result.success) {
    throw new Error(result.error || `Failed to read ${configPath}`);
  }

  const payload = extractJsonPayload(result.stdout);
  if (payload !== null) {
    printJson(payload);
    return;
  }

  printLine(result.stdout);
}

export function handleConfigSet(argv) {
  const { positionals, options } = parseOptions(argv, {
    boolean: ['--strict-json'],
    string: ['--account', '--group'],
  });
  const entry = resolveChannelEntry(positionals[0]);
  const fieldPath = positionals[1];
  const value = positionals[2];

  if (!fieldPath || value === undefined) {
    throw new Error('Usage: config-set <channel> <fieldPath> <value> [--account <id>] [--group <id>] [--strict-json]');
  }

  const configPath = buildConfigPath(entry, fieldPath, options, primaryChannelKey);
  const args = ['config', 'set', configPath, value];
  if (options.strict_json) {
    args.push('--strict-json');
  }

  const result = runCommand('openclaw', args);
  if (!result.success) {
    throw new Error(result.error || `Failed to update ${configPath}`);
  }

  printCommandResult(result);
}

export function handleConfigUnset(argv) {
  const { positionals, options } = parseOptions(argv, {
    string: ['--account', '--group'],
  });
  const entry = resolveChannelEntry(positionals[0]);
  const fieldPath = positionals[1];

  if (!fieldPath) {
    throw new Error('Usage: config-unset <channel> <fieldPath> [--account <id>] [--group <id>]');
  }

  const configPath = buildConfigPath(entry, fieldPath, options, primaryChannelKey);
  const result = runCommand('openclaw', ['config', 'unset', configPath]);
  if (!result.success) {
    throw new Error(result.error || `Failed to remove ${configPath}`);
  }

  printCommandResult(result);
}

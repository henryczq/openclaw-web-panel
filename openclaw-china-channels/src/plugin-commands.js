import { primaryPluginId, resolveChannelEntry } from '@openclaw/china-registry';
import { parseOptions, printCommandResult, runCommand } from './cli-runtime.js';

export function handlePluginInstall(argv) {
  const { positionals } = parseOptions(argv);
  const entry = resolveChannelEntry(positionals[0]);
  const result = runCommand('openclaw', ['plugins', 'install', entry.packageName]);
  if (!result.success) {
    throw new Error(result.error || `Failed to install ${entry.packageName}`);
  }

  printCommandResult(result);
}

export function handlePluginUpdate(argv) {
  const { positionals, options } = parseOptions(argv, { boolean: ['--dry-run'] });
  const entry = resolveChannelEntry(positionals[0]);
  const args = ['plugins', 'update', primaryPluginId(entry)];
  if (options.dry_run) {
    args.push('--dry-run');
  }

  const result = runCommand('openclaw', args);
  if (!result.success) {
    throw new Error(result.error || `Failed to update ${primaryPluginId(entry)}`);
  }

  printCommandResult(result);
}

export function handlePluginUninstall(argv) {
  const { positionals, options } = parseOptions(argv, { boolean: ['--dry-run', '--force'] });
  const entry = resolveChannelEntry(positionals[0]);

  if (!options.force && !options.dry_run) {
    throw new Error('Uninstall requires --force to avoid blocking on interactive confirmation.');
  }

  const args = ['plugins', 'uninstall', primaryPluginId(entry)];
  if (options.dry_run) {
    args.push('--dry-run');
  }
  if (options.force) {
    args.push('--force');
  }

  const result = runCommand('openclaw', args);
  if (!result.success) {
    throw new Error(result.error || `Failed to uninstall ${primaryPluginId(entry)}`);
  }

  printCommandResult(result);
}

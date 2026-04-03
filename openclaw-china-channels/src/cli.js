import { handleDocs, handleExamples, handleList, handleStatus } from './catalog-commands.js';
import { printError, printLine } from './cli-runtime.js';
import { handleConfigGet, handleConfigSet, handleConfigUnset } from './config-commands.js';
import { handleDoctor } from './doctor-command.js';
import { handlePluginInstall, handlePluginUninstall, handlePluginUpdate } from './plugin-commands.js';
import { handlePreflight } from './preflight-command.js';

const COMMANDS = {
  list: handleList,
  status: handleStatus,
  docs: handleDocs,
  examples: handleExamples,
  'config-get': handleConfigGet,
  'config-set': handleConfigSet,
  'config-unset': handleConfigUnset,
  install: handlePluginInstall,
  update: handlePluginUpdate,
  uninstall: handlePluginUninstall,
  doctor: handleDoctor,
  preflight: handlePreflight,
};

export async function main(argv = process.argv.slice(2)) {
  const command = argv[0];
  const rest = argv.slice(1);

  try {
    if (!command || command === 'help' || command === '--help' || command === '-h') {
      printHelp();
      return 0;
    }

    const handler = COMMANDS[command];
    if (!handler) {
      throw new Error(`Unknown command: ${command}`);
    }

    const result = handler(rest);
    if (result && typeof result.then === 'function') {
      return result.then(() => 0).catch((error) => {
        printError(error instanceof Error ? error.message : String(error));
        return 1;
      });
    }

    return 0;
  } catch (error) {
    printError(error instanceof Error ? error.message : String(error));
    return 1;
  }
}

export function printHelp() {
  printLine('OpenClaw Channel Helper');
  printLine('');
  printLine('Commands:');
  printLine('  list [--json]');
  printLine('  status [channel] [--json]');
  printLine('  docs <channel> [--json]');
  printLine('  examples <channel> [--json]');
  printLine('  config-get <channel> [fieldPath] [--account <id>] [--group <id>] [--json]');
  printLine('  config-set <channel> <fieldPath> <value> [--account <id>] [--group <id>] [--strict-json]');
  printLine('  config-unset <channel> <fieldPath> [--account <id>] [--group <id>]');
  printLine('  install <channel>');
  printLine('  update <channel> [--dry-run]');
  printLine('  uninstall <channel> [--dry-run] [--force]');
  printLine('  doctor [--json]');
  printLine('  preflight [--json]  # helper-local check');
}

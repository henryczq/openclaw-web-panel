import {
  buildConfigPath,
  extractJsonPayload,
  isObject,
  runCommand,
} from '@openclaw/china-runtime';

export {
  buildConfigPath,
  extractJsonPayload,
  isObject,
  runCommand,
};

export function printLine(text = '') {
  process.stdout.write(`${text}\n`);
}

export function printJson(value) {
  printLine(JSON.stringify(value, null, 2));
}

export function printError(text) {
  process.stderr.write(`${text}\n`);
}

export function printCommandResult(result) {
  if (result.stdout) {
    printLine(result.stdout);
  }
  if (result.stderr) {
    printLine(result.stderr);
  }
}

function toOptionKey(flag) {
  return flag.slice(2).replace(/-/g, '_');
}

export function parseOptions(argv, spec = {}) {
  const booleanFlags = new Set(spec.boolean || []);
  const stringFlags = new Set(spec.string || []);
  const options = {};
  const positionals = [];

  let index = 0;
  while (index < argv.length) {
    const token = argv[index];
    if (!token.startsWith('--')) {
      positionals.push(token);
      index += 1;
      continue;
    }

    if (booleanFlags.has(token)) {
      options[toOptionKey(token)] = true;
      index += 1;
      continue;
    }

    if (stringFlags.has(token)) {
      const nextIndex = index + 1;
      if (nextIndex >= argv.length || argv[nextIndex].startsWith('--')) {
        throw new Error(`Option ${token} requires a value.`);
      }

      options[toOptionKey(token)] = argv[nextIndex];
      index += 2;
      continue;
    }

    throw new Error(`Unknown option: ${token}`);
  }

  return { positionals, options };
}


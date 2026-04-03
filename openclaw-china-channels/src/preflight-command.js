import { checkHostEnvironment, runCommandAsync } from '@openclaw/china-runtime';
import { printJson, printLine } from './cli-runtime.js';

async function checkCommand(label, command, args, timeoutMs = 15000) {
  const result = await runCommandAsync(command, args, { timeoutMs });
  return {
    label,
    ok: result.success,
    command: [command, ...args].join(' '),
    detail: result.success ? undefined : (result.error || result.stderr || result.stdout || 'Command failed'),
  };
}

export async function handlePreflight(argv) {
  const json = Array.isArray(argv) && argv.includes('--json');
  const host = await checkHostEnvironment();

  const checks = await Promise.all([
    checkCommand('plugins_list', 'openclaw', ['plugins', 'list', '--json']),
    checkCommand('channels_config_get', 'openclaw', ['config', 'get', 'channels', '--json']),
  ]);

  const problems = [];
  if (!host.openclaw.installed) problems.push('OpenClaw 未安装');
  if (!host.gateway.running) problems.push('Gateway 未运行');
  if (!host.configExists) problems.push('OpenClaw 配置文件不存在');

  for (const check of checks) {
    if (!check.ok) {
      problems.push(`${check.label} 失败`);
    }
  }

  const payload = {
    ok: problems.length === 0,
    host,
    checks,
    problems,
  };

  if (json) {
    printJson(payload);
    return;
  }

  printLine('OpenClaw Channel Helper Preflight');
  printLine(`- Host ok: ${payload.ok ? 'true' : 'false'}`);
  printLine(`- OpenClaw installed: ${host.openclaw.installed ? 'true' : 'false'}`);
  printLine(`- Config exists: ${host.configExists ? 'true' : 'false'}`);
  printLine(`- Gateway running: ${host.gateway.running ? 'true' : 'false'}`);

  printLine('Command checks:');
  for (const check of checks) {
    printLine(`- ${check.label}: ${check.ok ? 'ok' : 'failed'}`);
    if (check.detail) {
      printLine(`  detail: ${check.detail}`);
    }
  }

  if (problems.length > 0) {
    printLine('Problems:');
    for (const problem of problems) {
      printLine(`- ${problem}`);
    }
  } else {
    printLine('Summary: preflight checks passed');
  }
}

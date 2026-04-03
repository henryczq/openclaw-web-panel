import { checkHostEnvironment } from '@openclaw/china-runtime';
import { printJson, printLine } from './cli-runtime.js';

export async function handleDoctor(argv) {
  const json = Array.isArray(argv) && argv.includes('--json');
  const state = await checkHostEnvironment();

  if (json) {
    printJson(state);
    return;
  }

  printLine('OpenClaw Channel Helper Doctor');
  printLine(`- 平台: ${state.platform} (${state.arch})`);
  printLine(`- 配置路径: ${state.configPath}`);
  printLine(`- 配置存在: ${state.configExists ? 'true' : 'false'}`);
  printLine(`- Node.js: ${state.node.installed ? state.node.version || 'installed' : 'missing'}`);
  printLine(`- npm: ${state.npm.installed ? state.npm.version || 'installed' : 'missing'}`);
  printLine(`- Git: ${state.git.installed ? state.git.version || 'installed' : 'missing'}`);
  printLine(`- OpenClaw: ${state.openclaw.installed ? state.openclaw.version || 'installed' : 'missing'}`);
  printLine(`- Gateway installed: ${state.gateway.installed ? 'true' : 'false'}`);
  printLine(`- Gateway running: ${state.gateway.running ? 'true' : 'false'}`);

  if (state.gateway.detail) {
    printLine(`- Gateway detail: ${state.gateway.detail}`);
  }
  if (state.gateway.runtimeVersion) {
    printLine(`- Gateway runtime: ${state.gateway.runtimeVersion}`);
  }
  if (typeof state.gateway.port === 'number') {
    printLine(`- Gateway port: ${state.gateway.port}`);
  }

  const problems = [];
  if (!state.node.installed) problems.push('Node.js 未安装');
  if (!state.npm.installed) problems.push('npm 未安装');
  if (!state.git.installed) problems.push('Git 未安装');
  if (!state.openclaw.installed) problems.push('OpenClaw 未安装');
  if (!state.configExists) problems.push('openclaw 配置文件不存在');
  if (!state.gateway.running) problems.push('Gateway 未运行');

  if (problems.length > 0) {
    printLine('问题摘要:');
    for (const problem of problems) {
      printLine(`- ${problem}`);
    }
  } else {
    printLine('状态摘要: 环境基础检查通过');
  }
}

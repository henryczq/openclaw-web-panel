#!/usr/bin/env node

import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const helperDir = path.resolve(__dirname, '..');
const repoRoot = path.resolve(helperDir, '..');
const distDir = path.join(helperDir, 'dist');
const packageDirName = 'openclaw-china-channels-skill';
const packageDistDir = path.join(distDir, packageDirName);
const dataDir = path.join(repoRoot, 'openclaw-china-definitions');
const runtimeDir = path.join(repoRoot, 'openclaw-china-runtime');
const catalogDir = path.join(repoRoot, 'openclaw-china-registry');
const bundleEntrypoint = path.join(packageDistDir, 'helper.entry.js');

function ensureDir(dirPath) {
  fs.mkdirSync(dirPath, { recursive: true });
}

function cleanDir(dirPath) {
  fs.rmSync(dirPath, { recursive: true, force: true });
  ensureDir(dirPath);
}

function copyFileSafe(source, target) {
  ensureDir(path.dirname(target));
  fs.copyFileSync(source, target);
}

function copyDirRecursive(sourceDir, targetDir) {
  ensureDir(targetDir);
  for (const entry of fs.readdirSync(sourceDir, { withFileTypes: true })) {
    const sourcePath = path.join(sourceDir, entry.name);
    const targetPath = path.join(targetDir, entry.name);
    if (entry.isDirectory()) {
      copyDirRecursive(sourcePath, targetPath);
    } else if (entry.isFile()) {
      copyFileSafe(sourcePath, targetPath);
    }
  }
}

function rewriteFile(filePath, transform) {
  const source = fs.readFileSync(filePath, 'utf8');
  const next = transform(source);
  fs.writeFileSync(filePath, next, 'utf8');
}

function writeEntrypoint() {
  const content = `#!/usr/bin/env node
import { main } from './src/cli.js';

main(process.argv.slice(2))
  .then((code) => {
    process.exitCode = code;
  })
  .catch((error) => {
    process.stderr.write(\`${'${error instanceof Error ? error.message : String(error)}'}\\n\`);
    process.exitCode = 1;
  });
`;
  fs.writeFileSync(bundleEntrypoint, content, 'utf8');
}

function writeDistSkillFile() {
  const content = `---
name: openclaw-china-channels
description: 用于通过中文口语或文字查询和维护 OpenClaw 的常用中国渠道：飞书/Lark (\`feishu\`)、钉钉 (\`dingtalk\`)、QQ Bot (\`qqbot\`)、个人微信 (\`openclaw-weixin\`)、微信公众号 (\`wechat-mp\`)、企业微信机器人 (\`wecom\`)、企业微信应用 (\`wecom-app\`)、企业微信客服 (\`wecom-kf\`)。适合放入其他 OpenClaw 环境或代理工具中独立加载。优先调用正式 \`openclaw plugins ...\` 与 \`openclaw config get/set/unset\`，不要手改 JSON。
---

# OpenClaw China Channels

这是独立分发版 skill，入口为 \`node helper.entry.js\`。
复制到目标环境时，请直接复制整个当前目录，不要只挑单个文件。

可用命令：
- \`list [--json]\`
- \`doctor [--json]\`
- \`preflight [--json]\`
- \`status [channel] [--json]\`
- \`docs <channel> [--json]\`
- \`examples <channel> [--json]\`
- \`config-get <channel> [fieldPath] [--account <id>] [--group <id>] [--json]\`
- \`config-set <channel> <fieldPath> <value> [--account <id>] [--group <id>] [--strict-json]\`
- \`config-unset <channel> <fieldPath> [--account <id>] [--group <id>]\`
- \`install <channel>\`
- \`update <channel> [--dry-run]\`
- \`uninstall <channel> [--dry-run] [--force]\`

仅在需要更细说明时再读取这些包内文件：
- \`references/overview.md\`
- \`references/channel-examples.json\`
- \`channel-plugin-details/<channel>.json\`
- \`skill-references/distribution-plan.md\`
- \`skill-references/standalone-skill-distribution.md\`

## 默认流程

1. 首次接手环境、跨机器执行、安装前检查、报错排查时，先执行 \`doctor\`；准备做实际渠道安装或配置前，再执行 helper 自带的 \`preflight\`
2. 先查状态：\`list\` 或 \`status\`
3. 再查说明或示例：\`docs\` / \`examples\`
4. 要改配置前先读当前值：\`config-get\`
5. 再执行 \`config-set\` / \`config-unset\`
6. 变更后执行 \`openclaw config validate\`
7. 插件安装、升级、卸载或核心凭证变更后，提醒用户通常需要重启 gateway

## 操作原则

- 插件安装、升级、卸载必须走 \`openclaw plugins install/update/uninstall\`
- 配置读取、写入、删除优先走 \`openclaw config get/set/unset\`
- 不要手改 \`openclaw.json\`
- 当前 \`config-set\` 只支持 \`--strict-json\`，不透传 \`--dry-run\`
- 如果只想验证而不真正升级，可优先使用 \`update <channel> --dry-run\` 或 \`uninstall <channel> --dry-run --force\`
- 多账号渠道优先写到 \`channels.<id>.accounts.<accountId>\`
- 飞书群策略等特殊覆盖按需写到 \`channels.feishu.accounts.<accountId>.groups.<groupId>\`，默认账号使用 \`channels.feishu.accounts.default.groups.<groupId>\`
- 如果需要给其它环境复用，以当前目录为 skill 根目录，不要再回头依赖 monorepo 里的兄弟目录
`;

  fs.writeFileSync(path.join(packageDistDir, 'SKILL.md'), content, 'utf8');
}

function writeVendorDataModule() {
  const content = `import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, '..');

export const DATA_PACKAGE_DIR = rootDir;
export const REGISTRY_PATH = path.join(DATA_PACKAGE_DIR, 'channel-plugins.registry.json');
export const DETAILS_DIR = path.join(DATA_PACKAGE_DIR, 'channel-plugin-details');
export const EXAMPLES_PATH = path.join(DATA_PACKAGE_DIR, 'references', 'channel-examples.json');

export function getChannelPluginDetailPath(detailId) {
  return path.join(DETAILS_DIR, \`${'${detailId}'}.json\`);
}
`;
  fs.writeFileSync(path.join(packageDistDir, 'vendor', 'china-definitions.js'), content, 'utf8');
}

function rewriteDistImports() {
  rewriteFile(path.join(packageDistDir, 'src', 'cli-runtime.js'), (source) =>
    source.replace(/from '@openclaw\/china-runtime'/g, "from '../vendor/china-runtime/index.js'"),
  );

  rewriteFile(path.join(packageDistDir, 'src', 'doctor-command.js'), (source) =>
    source.replace(/from '@openclaw\/china-runtime'/g, "from '../vendor/china-runtime/index.js'"),
  );

  rewriteFile(path.join(packageDistDir, 'src', 'preflight-command.js'), (source) =>
    source.replace(/from '@openclaw\/china-runtime'/g, "from '../vendor/china-runtime/index.js'"),
  );

  rewriteFile(path.join(packageDistDir, 'vendor', 'china-registry', 'index.js'), (source) =>
    source.replace(/from '@openclaw\/china-definitions'/g, "from '../china-definitions.js'"),
  );

  for (const fileName of ['catalog-commands.js', 'config-commands.js', 'plugin-commands.js', 'status-runtime.js']) {
    const filePath = path.join(packageDistDir, 'src', fileName);
    rewriteFile(filePath, (source) =>
      source.replace(/from '@openclaw\/china-registry'/g, "from '../vendor/china-registry/index.js'"),
    );
  }
}

function writeManifest() {
  const manifest = {
    generatedAt: new Date().toISOString(),
    mode: 'rewritten-dist',
    notes: [
      'This distribution build rewrites helper imports to local vendor files.',
      'The dist entrypoint should be runnable without workspace package resolution.',
    ],
    entrypoint: 'helper.entry.js',
    skill: {
      file: 'SKILL.md',
      runtime: 'node',
    },
  };
  fs.writeFileSync(path.join(packageDistDir, 'manifest.json'), JSON.stringify(manifest, null, 2), 'utf8');
}

function main() {
  cleanDir(distDir);
  ensureDir(packageDistDir);

  copyFileSafe(path.join(dataDir, 'channel-plugins.registry.json'), path.join(packageDistDir, 'channel-plugins.registry.json'));
  copyDirRecursive(path.join(dataDir, 'channel-plugin-details'), path.join(packageDistDir, 'channel-plugin-details'));
  copyDirRecursive(path.join(dataDir, 'references'), path.join(packageDistDir, 'references'));

  copyFileSafe(path.join(helperDir, 'references', 'distribution-plan.md'), path.join(packageDistDir, 'skill-references', 'distribution-plan.md'));
  copyFileSafe(
    path.join(helperDir, 'references', 'standalone-skill-distribution.md'),
    path.join(packageDistDir, 'skill-references', 'standalone-skill-distribution.md'),
  );
  copyFileSafe(path.join(runtimeDir, 'index.js'), path.join(packageDistDir, 'vendor', 'china-runtime', 'index.js'));
  copyFileSafe(path.join(catalogDir, 'index.js'), path.join(packageDistDir, 'vendor', 'china-registry', 'index.js'));
  copyFileSafe(path.join(helperDir, 'src', 'cli.js'), path.join(packageDistDir, 'src', 'cli.js'));
  copyFileSafe(path.join(helperDir, 'src', 'cli-runtime.js'), path.join(packageDistDir, 'src', 'cli-runtime.js'));
  copyFileSafe(path.join(helperDir, 'src', 'catalog-commands.js'), path.join(packageDistDir, 'src', 'catalog-commands.js'));
  copyFileSafe(path.join(helperDir, 'src', 'config-commands.js'), path.join(packageDistDir, 'src', 'config-commands.js'));
  copyFileSafe(path.join(helperDir, 'src', 'plugin-commands.js'), path.join(packageDistDir, 'src', 'plugin-commands.js'));
  copyFileSafe(path.join(helperDir, 'src', 'status-runtime.js'), path.join(packageDistDir, 'src', 'status-runtime.js'));
  copyFileSafe(path.join(helperDir, 'src', 'doctor-command.js'), path.join(packageDistDir, 'src', 'doctor-command.js'));
  copyFileSafe(path.join(helperDir, 'src', 'preflight-command.js'), path.join(packageDistDir, 'src', 'preflight-command.js'));

  writeEntrypoint();
  writeDistSkillFile();
  writeVendorDataModule();
  rewriteDistImports();
  writeManifest();
  console.log(`Distribution build generated at ${packageDistDir}`);
}

main();

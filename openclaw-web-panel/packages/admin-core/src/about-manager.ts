import fs from 'node:fs';
import path from 'node:path';
import type { AboutDocument } from '@openclaw-web-panel/admin-contract';

const DEFAULT_MARKDOWN = `# OpenClaw Web 管理面板

OpenClaw Web Panel 是 OpenClaw 的浏览器端配置控制台，用来集中管理当前环境的核心配置。

## 主要功能

- 在本地环境和远程副本环境之间切换
- 管理渠道、AI 服务商、模型、路由和工作空间
- 查看并编辑 \`openclaw.json\`
- 检查插件信息，并执行宿主机侧的常见操作

## 说明

- 当前环境决定了正在编辑哪一份 \`openclaw.json\`
- 宿主机侧操作会在启动 Web Panel 服务的那台机器上执行
- 如果你想更新本页内容，直接修改 markdown 源文件即可

## 相关链接

- OpenClaw: https://github.com/openclaw/openclaw
- OpenClaw Install: https://github.com/henryczq/openclaw-install
`;

export class AboutManager {
  constructor(private readonly sourcePath: string) {}

  getDocument(): AboutDocument {
    const exists = fs.existsSync(this.sourcePath);
    const markdown = exists ? fs.readFileSync(this.sourcePath, 'utf-8') : DEFAULT_MARKDOWN;
    const updatedAt = exists ? fs.statSync(this.sourcePath).mtime.toISOString() : undefined;

    return {
      title: '关于',
      sourcePath: path.resolve(this.sourcePath),
      markdown,
      updatedAt,
    };
  }
}

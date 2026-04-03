---
name: openclaw-china-channels
description: 用于通过中文口语或文字查询和维护 OpenClaw 的常用中国渠道：飞书/Lark (`feishu`)、钉钉 (`dingtalk`)、QQ Bot (`qqbot`)、个人微信 (`openclaw-weixin`)、微信公众号 (`wechat-mp`)、企业微信机器人 (`wecom`)、企业微信应用 (`wecom-app`)、企业微信客服 (`wecom-kf`)。当用户要查询插件安装状态、启用状态、版本信息、配置说明、配置示例，或要安装、升级、卸载插件、增删改渠道配置时使用。遇到跨机器、首次接手环境、配置失败排查、安装前检查、渠道操作前置检查时，先运行 `doctor`，再按需运行 helper 自带的 `preflight`。优先调用正式 `openclaw plugins ...` 与 `openclaw config get/set/unset`，不要手改 JSON。
---

# OpenClaw China Channels

默认使用 `node scripts/openclaw-china-channels.js`。

如果要复制到其它环境或其它代理工具里作为独立 skill 使用，不要直接复制当前源码目录。先执行：

```bash
npm run build:dist --workspace @openclaw/china-channels
```

再复制整个 `dist/openclaw-china-channels-skill/` 目录，并在目标环境里使用 `node helper.entry.js` 作为入口。

可用命令：
- `list [--json]`
- `doctor [--json]`
- `preflight [--json]`
- `status [channel] [--json]`
- `docs <channel> [--json]`
- `examples <channel> [--json]`
- `config-get <channel> [fieldPath] [--account <id>] [--group <id>] [--json]`
- `config-set <channel> <fieldPath> <value> [--account <id>] [--group <id>] [--strict-json]`
- `config-unset <channel> <fieldPath> [--account <id>] [--group <id>]`
- `install <channel>`
- `update <channel> [--dry-run]`
- `uninstall <channel> [--dry-run] [--force]`

只有在需要更细字段说明、渠道示例、分发规划或注意事项时再读取：
- `../openclaw-china-definitions/references/overview.md`
- `../openclaw-china-definitions/references/channel-examples.json`
- `../openclaw-china-definitions/channel-plugin-details/<channel>.json`
- `references/distribution-plan.md`
- `references/standalone-skill-distribution.md`

## 复用与分发

- 当前目录是 monorepo 内的源码态 skill，适合在 `openclaw-admin-suite` 工作区里开发、联调和测试
- 要给其它地方复用时，以 `dist/openclaw-china-channels-skill/` 为准，不要把 `node_modules`、源码态依赖关系一起当成交付物
- 外部环境至少需要能读取 `SKILL.md`、执行 `node helper.entry.js`，并访问同目录下的 `src/`、`vendor/`、`references/`、`channel-plugin-details/`
- 如果外部环境缺少 `openclaw` CLI，本 skill 仍然不能完成安装、升级、配置写入这类真实操作

## 支持渠道

- 飞书 / Lark / `feishu`
- 钉钉 / `dingtalk`
- QQ / QQ Bot / `qqbot`
- 个人微信 / 微信个人号 / `openclaw-weixin`
- 微信公众号 / 公众号 / `wechat-mp`
- 企业微信 / 企微机器人 / `wecom`
- 企业微信应用 / 企微应用 / `wecom-app`
- 企业微信客服 / 企微客服 / `wecom-kf`

如果用户只说“微信”或“企微”这类可能对应多个渠道的口语，先用一句短问句确认具体渠道。

## 默认流程

1. 首次接手环境、跨机器执行、安装前检查、报错排查时，先执行 `doctor`；准备做实际渠道安装或配置前，再执行 helper 自带的 `preflight`
2. 先查状态：`list` 或 `status`
3. 再查说明或示例：`docs` / `examples`
4. 要改配置前先读当前值：`config-get`
5. 再执行 `config-set` / `config-unset`
6. 变更后执行 `openclaw config validate`
7. 插件安装、升级、卸载或核心凭证变更后，提醒用户通常需要重启 gateway

## 操作原则

- 插件安装、升级、卸载必须走 `openclaw plugins install/update/uninstall`
- 配置读取、写入、删除优先走 `openclaw config get/set/unset`
- 不要手改 `openclaw.json`
- helper 当前 `config-set` 只支持 `--strict-json`，不透传 `--dry-run`
- 如果只想验证而不真正升级，可在 `update <channel> --dry-run` 或 `uninstall <channel> --dry-run --force` 里先做预演
- 多账号渠道优先写到 `channels.<id>.accounts.<accountId>`
- 飞书群策略等特殊覆盖按需写到 `channels.feishu.accounts.<accountId>.groups.<groupId>`，默认账号使用 `channels.feishu.accounts.default.groups.<groupId>`
- 渠道名有歧义、要卸载插件、或要批量改多个字段时，先确认一次
- 如果 helper 的 `preflight` 未通过，优先解释失败项，不要直接继续执行高风险写操作
- 如果 `doctor` 和 helper 的 `preflight` 已通过，再进入具体渠道配置步骤

## 输出风格

- 用户只是查询状态时，先给简短结论，再补关键细节
- 用户要执行变更时，先复述准备执行的命令，再执行
- 插件安装、升级、卸载或核心凭证变更后，提醒用户通常需要重启 gateway

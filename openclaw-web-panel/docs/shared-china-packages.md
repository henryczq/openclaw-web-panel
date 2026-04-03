# Shared China Packages

## Goal

避免 `openclaw-china-definitions`、`openclaw-china-registry`、`openclaw-china-runtime`、`openclaw-china-channels` 在多个项目中各维护一份，导致修改落在错误目录、行为不一致、排查困难。

## Single Source Of Truth

以下目录是 `openclaw-admin-suite` 下的共享真源：

- `../openclaw-china-definitions`
- `../openclaw-china-registry`
- `../openclaw-china-runtime`
- `../openclaw-china-channels`

`openclaw-web-panel` 只是这些共享包的消费者，不再把自己目录下的同名副本视为活跃源码。

原先位于 `openclaw-web-panel/` 下的历史副本已经移动到：

- `/home/zzgzczq/01-AI/03-openclaw-all/backup/openclaw-web-panel-legacy-china-packages`

## Current Rule

- 改中国渠道定义，只改 `openclaw-admin-suite/openclaw-china-definitions`
- 改 registry，只改 `openclaw-admin-suite/openclaw-china-registry`
- 改 runtime，只改 `openclaw-admin-suite/openclaw-china-runtime`
- 改 helper CLI，只改 `openclaw-admin-suite/openclaw-china-channels`
- 改面板，只改 `openclaw-admin-suite/openclaw-web-panel`

## Dependency Rule

`openclaw-web-panel` 内层面板包通过相对 `file:` 依赖直接引用 suite 根目录共享包：

- `@openclaw/china-registry -> file:../../../../openclaw-china-registry`
- `@openclaw/china-runtime -> file:../../../../openclaw-china-runtime`

这样做的目的：

- 面板和 helper 共用同一套 shared package
- 避免在 `openclaw-web-panel` 目录下再维护第二份定义
- 明确真正应该编辑的位置

## Workspace Rule

`openclaw-web-panel/package.json` 只保留面板自己的 workspace：

- `openclaw-web-panel`
- `openclaw-web-panel/apps/*`
- `openclaw-web-panel/packages/*`

helper 相关脚本改为显式走 suite 根目录共享项目：

- `npm --prefix ../openclaw-china-channels run help`
- `npm --prefix ../openclaw-china-channels run start`
- `node --test ../openclaw-china-channels/src/*.test.js`

## Install Rule

当前 `openclaw-admin-suite/` 根目录还不是统一的 npm workspace 根，所以依赖安装按项目分别进行：

- 面板项目安装：
  - 在 `openclaw-admin-suite/openclaw-web-panel` 执行 `npm install`
- helper 项目安装：
  - 在 `openclaw-admin-suite/openclaw-china-channels` 执行 `npm install`
- registry 项目安装：
  - 在 `openclaw-admin-suite/openclaw-china-registry` 执行 `npm install`

第一次拉代码后，推荐的 bootstrap 顺序：

1. `cd openclaw-admin-suite/openclaw-china-registry && npm install`
2. `cd openclaw-admin-suite/openclaw-china-channels && npm install`
3. `cd openclaw-admin-suite/openclaw-web-panel && npm install`

如果只安装了 `openclaw-web-panel`，但没有安装上层共享 helper 项目，那么下面这些命令可能失败：

- `npm run helper:help`
- `npm run helper:test`
- `npm run test:shared`

## Editing Checklist

每次准备修改之前，先确认：

1. 我改的是共享包，还是面板本身。
2. 如果是共享包，路径是否在 `openclaw-admin-suite/openclaw-china-*`。
3. 如果是面板，路径是否在 `openclaw-admin-suite/openclaw-web-panel/openclaw-web-panel`。
4. 不要进入 backup 里的历史同名副本做功能开发修改。

## Follow-up Suggestion

当前这些历史副本已经移出工作目录。后续如果确认 backup 也不再需要，可以再单独清理 backup。

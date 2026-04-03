# OpenClaw China Channels Distribution Plan

## 目标

把 `openclaw-china-channels` 从当前 monorepo 内部工具，收敛成可分发、可迁移、可打包的 Skill 产物。

## 当前状态

已经具备：

- 公共运行时包：`@openclaw/china-runtime`
- 渠道目录逻辑：`@openclaw/china-registry`
- Helper CLI：`@openclaw/china-channels`
- Skill 主文档：`SKILL.md`
- Skill 内部参考数据：
  - `../openclaw-china-definitions/references/channel-examples.json`
  - `../openclaw-china-definitions/channel-plugin-details/*.json`
  - `../openclaw-china-definitions/references/overview.md`

## 仍未完全可分发的点

### 1. 运行时代码仍依赖 workspace 包

当前 helper 依赖：

- `@openclaw/china-registry`
- `@openclaw/china-runtime`

而 `@openclaw/china-registry` 又依赖：

- `@openclaw/china-definitions`

因此如果直接把 `openclaw-china-channels/` 单独拿到另一台机器，脚本运行时仍会缺少这些包。

### 2. 数据文件仍由 `@openclaw/china-definitions` 在运行时定位

`@openclaw/china-definitions/index.js` 通过包内路径读取：

- `channel-plugins.registry.json`
- `channel-plugin-details/*.json`
- `references/channel-examples.json`
- `references/overview.md`

如果做 bundle，需要确保这些文件：

- 也被复制到分发目录
- 或者被转换为内联数据

## 推荐路线

### 路线 A（推荐）

做一个分发构建步骤，把 helper 运行时代码与其依赖一起整理到 `dist/`，并复制数据文件到分发目录。

#### 分发目录建议

```text
openclaw-china-channels/
  SKILL.md
  references/
  scripts/
    openclaw-china-channels.js
  dist/
    openclaw-china-channels-skill/
      helper.entry.js
      channel-plugins.registry.json
      channel-plugin-details/
      references/channel-examples.json
      references/overview.md
```

#### 运行方式

把分发目录中的 `helper.entry.js` 作为独立入口执行。

### 路线 B

保留源码结构，但要求目标机器先安装 npm 依赖。

不推荐作为 Skill 分发默认路线，因为对使用者环境要求更高。

## 推荐实施顺序

1. 新增构建脚本，把 helper 入口和依赖整理到 `dist/openclaw-china-channels-skill/`
2. 复制 `openclaw-china-definitions` 的 registry、detail、examples 到分发目录
3. 让分发入口读取分发目录下的数据路径，而不是 workspace 包路径
4. 增加一个 smoke test：
   - `help`
   - `doctor --json`
   - helper `preflight --json`
   - `status feishu --json`

## 最小可行分发版要求

至少满足：

- 不依赖 `../openclaw-china-definitions`
- 不依赖 workspace `file:` 包
- 拿到 skill 目录后，可执行：
  - `doctor`
  - helper `preflight`
  - `status`
  - `docs`
  - `examples`

## 后续建议

如果这条线继续推进，下一步优先做：

- 继续维护 `build:dist` 脚本
- 视需要补一个 `sync:dist-data` 脚本
- 再决定是用 `esbuild` 还是保持源码分发

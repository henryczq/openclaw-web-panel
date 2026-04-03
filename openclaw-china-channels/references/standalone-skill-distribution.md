# OpenClaw China Channels 独立 Skill 分发说明

这份文档说明如何在不改变现有源码结构的前提下，把 `openclaw-china-channels` 作为“可独立加载的 skill 分发包”提供给其他 OpenClaw 环境或其他代理工具。

## 先说结论

- 可以给其它地方复用，但不要直接复制当前 `openclaw-china-channels/` 源码目录
- 正确做法是先生成 `dist/openclaw-china-channels-skill/`，再复制整个分发目录
- 外部使用时以分发包内的 `SKILL.md` 和 `helper.entry.js` 为准，不要再引用 `../openclaw-china-definitions` 这类源码态相对路径

## 目标

当前仓库内的 `openclaw-china-channels` 处于源码工作区模式，依赖：

- `@openclaw/china-registry`
- `@openclaw/china-runtime`
- `@openclaw/china-definitions`

在 monorepo 内开发和联调时，这些依赖通过 workspace 正常解析。
但如果只复制 `openclaw-china-channels` 单个目录到其他环境，这些依赖会丢失，导致 helper 无法独立运行。

独立 skill 分发的目标是：

- 不改变现有源码目录结构
- 保留现有 workspace 开发方式
- 额外生成一份可单独带走的 `dist/` 目录
- 让外部环境只拿 `dist/` 就可以加载 helper skill

## 不会影响现有结构

独立分发不是重构源码目录，也不是替换现有结构。

保留不变的内容：

- `openclaw-china-channels/src/`
- `openclaw-china-channels/scripts/`
- `openclaw-china-channels/SKILL.md`
- monorepo workspaces
- 本地开发和调试方式

额外产出的内容：

- `openclaw-china-channels/dist/`

也就是说：

- 源码目录用于开发
- `dist/` 用于分发

两者并存，不互相替代。

## 当前分发入口

分发脚本：

- `openclaw-china-channels/scripts/build-dist.js`

分发产物入口：

- `openclaw-china-channels/dist/openclaw-china-channels-skill/helper.entry.js`

分发版 skill 说明文件：

- `openclaw-china-channels/dist/openclaw-china-channels-skill/SKILL.md`

分发元信息：

- `openclaw-china-channels/dist/openclaw-china-channels-skill/manifest.json`

## dist 目录的职责

`dist/` 的设计目标是“自包含”。

它会包含：

- helper 的运行入口
- helper 的命令源码副本
- 本地 vendor 化的 `china-registry`
- 本地 vendor 化的 `china-runtime`
- 从 `china-definitions` 复制过来的 registry、detail、examples、references
- 面向外部加载的 `SKILL.md`

这样外部环境不需要知道 monorepo 的兄弟目录结构，也不需要保留：

- `../openclaw-china-definitions`
- `../openclaw-china-registry`
- `../openclaw-china-runtime`

## dist 内建议结构

当前目标结构类似：

```text
dist/
  openclaw-china-channels-skill/
    SKILL.md
    helper.entry.js
    manifest.json
    channel-plugins.registry.json
    channel-plugin-details/
    references/
      overview.md
      channel-examples.json
    skill-references/
      distribution-plan.md
    src/
      cli.js
      cli-runtime.js
      catalog-commands.js
      config-commands.js
      plugin-commands.js
      status-runtime.js
      doctor-command.js
      preflight-command.js
    vendor/
      china-definitions.js
      china-registry/
        index.js
      china-runtime/
        index.js
```

## 分发版和源码版 SKILL 的区别

源码版 `SKILL.md` 面向 monorepo 内使用，允许引用源码相对路径，例如：

- `../openclaw-china-definitions/references/overview.md`
- `../openclaw-china-definitions/references/channel-examples.json`
- `../openclaw-china-definitions/channel-plugin-details/<channel>.json`

分发版 `dist/SKILL.md` 面向独立加载，只能引用包内路径，例如：

- `references/overview.md`
- `references/channel-examples.json`
- `channel-plugin-details/<channel>.json`
- `skill-references/distribution-plan.md`

这也是为什么分发版必须单独生成自己的 `SKILL.md`，不能直接复用源码版。

## 如何生成独立 skill 分发包

在 `openclaw-admin-suite` 根目录下执行：

```bash
npm run build:dist --workspace @openclaw/china-channels
```

生成后，实际可带走的目录为：

```text
openclaw-china-channels/dist/openclaw-china-channels-skill/
```

把整个目录复制到目标环境即可。

如果发现当前 `dist/` 目录里有旧产物或结构不一致，以这次脚本重新生成的结果为准，不要手工拼装。

## 如何给其他 OpenClaw 或其他工具接入

推荐方式是把 `openclaw-china-channels-skill/` 作为一个完整 skill 目录挂载，而不是只复制其中某几个文件。

外部工具至少需要：

- 能读取 `SKILL.md`
- 能执行 `node helper.entry.js`
- 能访问同目录内的 `src/`、`vendor/`、`references/`、`channel-plugin-details/`

接入时建议直接以该目录为 skill 根目录，不要再手工拆分。

## 外部接入时的基本要求

目标环境至少应具备：

- Node.js
- `openclaw` CLI
- helper 运行时需要的系统能力

如果外部环境只是拿到 skill 包，但本机没有 `openclaw` 命令，那么：

- `doctor`
- `preflight`
- `status`
- `config-get`
- `config-set`
- `install/update/uninstall`

这些命令都无法正常工作。

所以 `dist/` 是“脱离 monorepo 可运行”，不是“脱离 OpenClaw 生态完全无依赖”。

## 适用场景

适合做独立 skill 分发的场景：

- 给另一台机器使用
- 给另一个 OpenClaw 环境加载
- 给其他代理工具接入
- 做内部交付包

不必单独分发的场景：

- 仍然只在当前 monorepo 内开发和调试
- 只在本机当前仓库中使用 helper

## 当前边界

已经独立化的部分：

- 渠道目录能力
- 渠道 detail 和 example 数据
- runtime 命令能力
- 状态汇总核心逻辑
- skill 分发说明文件

仍然属于 helper 自己的边界：

- `loadChannelsConfig` 和 `loadPluginsPayload` 这类 CLI I/O 外壳
- `build-dist.js` 这类分发时的 vendor 或 rewrite 逻辑

这两类内容保留在 helper 自己这里是正常的，不算共享层缺失。

## 建议

如果目标是长期把 helper 作为外部 skill 交付，建议遵循下面的约束：

1. 外部交付时只交付 `dist/openclaw-china-channels-skill/`，不要交付源码态目录
2. 所有外部说明都以分发包内的 `SKILL.md` 为准
3. 每次共享 registry、runtime、definitions 发生变更后，重新生成一次 `dist/`
4. 不要让外部环境依赖 `../openclaw-china-definitions` 这类源码态路径

## 一句话总结

`openclaw-china-channels` 的独立 skill 分发，不是改现有工程结构，而是在现有结构不动的情况下，额外生成一个可单独带走、可被其他工具加载的 `dist/` 副本。

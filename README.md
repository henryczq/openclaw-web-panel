# openclaw-admin-suite

`openclaw-admin-suite` 是当前这组中国渠道扩展和管理面板的总目录。

## 目录职责

- `openclaw-china-definitions`
  - 中国渠道定义的唯一真源。
- `openclaw-china-registry`
  - 基于 definitions 的共享解析层。
- `openclaw-china-runtime`
  - 面板和 helper 共用的运行时工具层。
- `openclaw-china-channels`
  - helper CLI 的唯一真源。
- `openclaw-web-panel`
  - Web 管理面板项目。

## 当前编辑规则

- 改中国渠道定义，只改 `openclaw-china-definitions`
- 改 registry，只改 `openclaw-china-registry`
- 改 runtime，只改 `openclaw-china-runtime`
- 改 helper CLI，只改 `openclaw-china-channels`
- 改面板，只改 `openclaw-web-panel`

## 关于 `openclaw-web-panel` 里的同名目录

`openclaw-web-panel/` 目录下原来有一些历史副本，例如：

- `openclaw-web-panel/openclaw-china-definitions`
- `openclaw-web-panel/openclaw-china-registry`
- `openclaw-web-panel/openclaw-china-runtime`
- `openclaw-web-panel/openclaw-china-channels`

这些目录现在不应再作为主编辑入口。当前活跃面板已经改为依赖本目录上一级的共享包真源。

这些历史副本已经移动到：

- `/home/zzgzczq/01-AI/03-openclaw-all/backup/openclaw-web-panel-legacy-china-packages`

是否必须保留：

- 对当前活跃面板运行来说，不是必须的。
- 现在它们已经从 `openclaw-web-panel/` 当前工作目录移走，保留在 backup 中。

## 推荐做法

短期：

- 不再把 backup 里的历史副本挪回工作目录。
- 只在上层共享包目录和活跃面板目录改代码。

后续如果要彻底清理：

1. 先统一清理 `openclaw-web-panel` 目录里的历史副本引用。
2. 再删除这些历史副本目录，或改成软链接。
3. 重新执行安装和验证。

## 安装说明

当前 `openclaw-admin-suite/` 根还不是统一 npm workspace 根，所以依赖安装按项目分别进行：

```bash
cd openclaw-china-registry && npm install
cd ../openclaw-china-channels && npm install
cd ../openclaw-web-panel && npm install
```

## 进一步说明

关于共享包引用规则，见：

- `openclaw-web-panel/docs/shared-china-packages.md`

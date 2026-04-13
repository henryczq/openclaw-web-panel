# OpenClaw Web Panel

OpenClaw 可视化管理面板 —— 通过 Web 界面轻松管理 OpenClaw AI Agent 框架的配置、渠道、插件和模型。
一款适合中国人的OpenClaw配置管理面板，主要关注渠道插件的管理。包括中国目前的支持的8个渠道：
- 飞书
- 钉钉
- QQ
- 个人微信
- 微信公众号
- 企业微信机器人
- 企业微信应用
- 企业微信客服

## 说明
功能持续完善中，有些功能还未进行完整的测试，欢迎大家提出宝贵的意见和建议。
个人开发精力有限，希望感兴趣的朋友可以一起开发、维护，帮忙做测试、体验也可以，一起做好。


## 项目结构

- `openclaw-web-panel`
  - 管理面板项目
- `openclaw-china-channels`
  - Node.js 助手 CLI 和技能包，用于中国渠道的查询、配置、安装、诊断和接入支持
- `openclaw-china-definitions`
  - 共享静态定义包
  - 包含注册表、详情、示例和参考文档
- `openclaw-china-registry`
  - 共享查找和规范化包
  - 包含注册表解析、详情查找、别名解析和共享状态组合
- `openclaw-china-runtime`
  - 共享运行时集成包
  - 包含命令执行、配置路径和管理工具使用的主机或运行时检查

## 共享包约定

- `openclaw-admin-suite/openclaw-china-definitions`
  - 中国渠道定义的唯一真源。
- `openclaw-admin-suite/openclaw-china-registry`
  - 基于 definitions 的共享解析层。
- `openclaw-admin-suite/openclaw-china-runtime`
  - 面板和 helper 共用的运行时工具层。
- `openclaw-admin-suite/openclaw-china-channels`
  - helper CLI 的唯一真源。
- `openclaw-admin-suite/openclaw-web-panel`
  - 只消费上面这些共享包，不再把自己目录里的同名副本当成活跃 workspace。

当前约定：

- 修改中国渠道定义时，只改 suite 根目录下的 `openclaw-china-*` 目录。
- `openclaw-web-panel` 通过相对 `file:` 依赖引用 suite 根目录的共享包。
- `openclaw-web-panel` 根目录里的同名 `openclaw-china-*` 目录视为历史副本，不应继续作为主编辑入口。
- 由于 `openclaw-admin-suite/` 根目录目前还不是统一 npm workspace，`openclaw-web-panel`、`openclaw-china-channels`、`openclaw-china-registry` 需要分别执行各自的 `npm install`。

详细说明见 [docs/shared-china-packages.md](openclaw-web-panel/docs/shared-china-packages.md)。

## 功能截图
### 渠道配置
主要渠道全部可视化配置
![alt text](openclaw-web-panel/docs/images/channels.png)
支持飞书多账号配置
![alt text](openclaw-web-panel/docs/images/channels-duo.png)

### AI配置
AI模型接入和配置
![alt text](openclaw-web-panel/docs/images/AIconfig.png)

### 工作空间
可以进行工作空间和路由管理，配置多个agent
![alt text](openclaw-web-panel/docs/images/ws-1.png)
对每一个工作空间的文件进行编辑管理
![alt text](openclaw-web-panel/docs/images/ws2.png)

### 插件管理
中国渠道的8个插件进行安装、启用、更新、卸载管理
![alt text](openclaw-web-panel/docs/images/plugins-1.png)

## 部署
 
 ### linux
```
export OPENCLAW_WEB_PANEL_USERNAME="admin"
export OPENCLAW_WEB_PANEL_PASSWORD="你的强密码"
export PORT=1893
curl -L "https://gitee.com/CzqOpenSource/openclaw-admin-suite/raw/master/server/deploy-from-gitee.sh" | bash

```

### windows

```powershell
$env:OPENCLAW_WEB_PANEL_USERNAME="admin"
$env:OPENCLAW_WEB_PANEL_PASSWORD="你的强密码"
$env:PORT="1893"
$tmp = Join-Path $env:TEMP "deploy-from-gitee.ps1"
Invoke-WebRequest "https://gitee.com/CzqOpenSource/openclaw-admin-suite/raw/master/server/deploy-from-gitee.ps1" -OutFile $tmp
powershell -ExecutionPolicy Bypass -File $tmp
```

## 常用命令

从 suite 根目录运行：

```bash
cd openclaw-web-panel
npm install
npm run dev
npm run check
npm run test:run
npm run helper:help
npm run helper:test
npm run test:shared
```
## 功能特性


### 配置管理
- **配置文件编辑** —— 可视化编辑 OpenClaw 核心配置
- **配置备份与还原** —— 自动备份，一键回滚
- **多环境管理** —— 本地/远程环境切换、配置同步
![配置管理](openclaw-web-panel/images/image-1.png)

### 渠道设置
统一管理各类即时通讯渠道：

| 渠道类型 | 功能支持 |
|---------|---------|
| 飞书 | 多账号管理、群组配置、事件订阅 |
| 钉钉 | 机器人配置、企业内部应用 |
| QQ | 频道管理、消息接入 |
| 企业微信 | 机器人、应用、客服三种模式 |
| 微信公众号 | 服务号/订阅号配置 |
| 个人微信 | 多账号管理 |

![渠道设置](openclaw-web-panel/images/image.png)
可以配置多账号：
![多账号配置](openclaw-web-panel/images/image-2.png)


### 路由与工作空间（多个agent管理）
- **智能路由** —— 按渠道、群组、用户路由到不同 Agent
- **工作空间管理** —— 多 Agent 隔离配置
- **绑定关系可视化** —— 清晰展示路由规则

![路由与工作空间](openclaw-web-panel/images/image-3.png)

### 插件管理
- **通用插件** —— 安装、启用、禁用、卸载
- **渠道插件** —— 专门针对 IM 平台的插件管理
- **版本检测** —— 自动检查插件更新
主要是对中国的渠道插件进行管理：
![插件管理](openclaw-web-panel/images/image-4.png)


### AI 模型配置
- **多服务商管理** —— OpenAI、Anthropic、Azure、本地模型等
- **模型连通性测试** —— 一键测试 API 可用性
- **延迟检测** —— 自动测量响应时间
- **拖拽排序** —— 自定义模型优先级

![AI 模型配置](openclaw-web-panel/images/image-5.png)



## 技术架构

```
openclaw-web-panel/
├── apps/
│   ├── server/          # Express 后端服务
│   └── web/             # React + Vite 前端
├── packages/
│   ├── admin-contract/  # 类型定义与接口契约
│   ├── admin-client/    # API 客户端
│   ├── admin-core/      # 核心业务逻辑
│   └── admin-ui/        # UI 组件与页面
└── content/
    └── about.md         # 关于页面内容
```

## 快速开始

### 环境要求
- Node.js 18+
- npm 9+

### 安装依赖

```bash
cd openclaw-web-panel
npm install
```

### 开发模式

同时启动前端和后端：

```bash
cd openclaw-web-panel
npm run dev
```

或分别启动：

```bash
cd openclaw-web-panel
# 终端 1：启动后端服务
npm run dev:server

# 终端 2：启动前端开发服务器
cd openclaw-web-panel
npm run dev:web
```

访问 http://localhost:1420 打开面板。

### 生产构建

```bash
cd openclaw-web-panel
# 构建前端
npm run build:web

# 启动生产服务器
npm run start:docker
```

## Docker 部署

### 使用 Docker Compose

```bash
cd openclaw-web-panel
docker-compose up -d
```

访问 http://localhost:1893 打开面板。

### 使用 Dockerfile

```bash
cd openclaw-web-panel
# 构建镜像
docker build -t openclaw-web-panel .

# 运行容器
docker run -d \
  -p 1893:1893 \
  -v ~/.openclaw:/root/.openclaw \
  -v ~/.openclaw-installer:/root/.openclaw-installer \
  openclaw-web-panel
```

## Gitee 上传与一键部署

如果你准备把这个项目单独推到 Gitee，并在 Linux / Windows 上一键部署，直接看：

```text
openclaw-web-panel/GITEE-DEPLOY.md
```

配套脚本在：

- `../server/deploy-from-gitee.ps1`
- `../server/deploy-from-gitee.sh`
- `../server/install-panel-service.ps1`
- `../server/install-panel-service.sh`
- `../server/update-panel-service.ps1`
- `../server/update-panel-service.sh`
- `../server/uninstall-panel-service.ps1`
- `../server/uninstall-panel-service.sh`

## 配置说明

### 环境变量

复制 `.env.example` 为 `.env` 并修改：

```bash
cd openclaw-web-panel
cp .env.example .env
```

| 变量名 | 说明 | 默认值 |
|-------|------|--------|
| `PORT` | 服务端口 | `1893` |
| `NODE_ENV` | 运行环境 | `development` |

### 配置文件路径

面板会自动读取以下位置的 OpenClaw 配置：

- **Windows**: `C:\Users\<用户名>\.openclaw\openclaw.json`
- **macOS/Linux**: `~/.openclaw/openclaw.json`

多环境配置存储在：
- **Windows**: `C:\Users\<用户名>\.openclaw-installer\config-environments.json`
- **macOS/Linux**: `~/.openclaw-installer/config-environments.json`

## API 接口

面板提供 RESTful API，所有接口以 `/api` 为前缀：

| 接口 | 说明 |
|-----|------|
| `GET /api/config` | 获取配置 |
| `POST /api/config` | 保存配置 |
| `GET /api/channels` | 获取渠道列表 |
| `GET /api/plugins` | 获取插件状态 |
| `POST /api/channel-plugins/install` | 安装渠道插件 |
| `GET /api/ai/models` | 获取 AI 模型列表 |
| `POST /api/message/test` | 测试消息发送 |

详细 API 文档请参考源码中的路由定义。

## 开发指南

### 项目结构

```
apps/server/src/routes/     # API 路由
packages/admin-core/src/    # 业务逻辑管理器
packages/admin-ui/src/pages/ # 页面组件
```

### 添加新的渠道支持

1. 在 `packages/admin-contract/src/index.ts` 添加类型定义
2. 在 `packages/admin-core/src/` 创建管理器（如 `weixin-manager.ts`）
3. 在 `apps/server/src/routes/` 创建路由
4. 在 `packages/admin-ui/src/pages/channels/` 创建配置页面
5. 在 `packages/admin-client/src/index.ts` 添加 API 方法

### 代码检查

```bash
# TypeScript 类型检查
npm run check

# 运行测试
npm run test

# 测试覆盖率
npm run test:coverage
```

## 贡献指南

欢迎提交 Issue 和 Pull Request！

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/amazing-feature`)
3. 提交更改 (`git commit -m 'Add some amazing feature'`)
4. 推送到分支 (`git push origin feature/amazing-feature`)
5. 创建 Pull Request

## 许可证

MIT

## 相关项目

- [OpenClaw](https://github.com/OpenClaw/OpenClaw) —— AI Agent 框架本体


---

<p align="center">
  Made with ❤️ for OpenClaw Community
</p>

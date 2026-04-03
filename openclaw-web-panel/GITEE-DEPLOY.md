# OpenClaw Web Panel 部署说明

这份文档只面向部署用户。

目标是让你在 Linux 或 Windows 服务器上，尽量少操作地完成：

1. 从 Gitee 拉取代码
2. 安装依赖并构建
3. 注册为守护进程
4. 后续一键更新重启
5. 一键卸载服务

## 适用仓库

当前部署仓库地址：

```text
https://gitee.com/CzqOpenSource/openclaw-admin-suite.git
```

实际面板目录在仓库内：

```text
openclaw-web-panel
```

## 部署前提

### Linux

需要具备：

- `git`
- `node`
- `npm`
- `systemctl`
- `sudo`

### Windows

需要具备：

- `git`
- `node`
- `npm`
- `nssm`

## 一键部署并注册守护进程

### Linux

直接远程执行：

```bash
export OPENCLAW_WEB_PANEL_USERNAME="admin"
export OPENCLAW_WEB_PANEL_PASSWORD="你的强密码"
export PORT=1893
curl -L "https://gitee.com/CzqOpenSource/openclaw-admin-suite/raw/master/server/deploy-from-gitee.sh" | bash
```

执行完成后会：

- clone 或更新 `~/openclaw-admin-suite`
- 进入 `openclaw-web-panel`
- 安装依赖
- 构建前端
- 注册 `systemd` 服务
- 立即启动

默认服务名：

```text
openclaw-web-panel
```

### Windows

直接远程执行：

```powershell
$env:OPENCLAW_WEB_PANEL_USERNAME="admin"
$env:OPENCLAW_WEB_PANEL_PASSWORD="你的强密码"
$env:PORT="1893"
$tmp = Join-Path $env:TEMP "deploy-from-gitee.ps1"
Invoke-WebRequest "https://gitee.com/CzqOpenSource/openclaw-admin-suite/raw/master/server/deploy-from-gitee.ps1" -OutFile $tmp
powershell -ExecutionPolicy Bypass -File $tmp
```

说明：

- 当前仓库默认按 `master` 分支部署
- 如果你后面切换到 `main`，再额外设置 `BRANCH=main` 即可

执行完成后会：

- clone 或更新 `$HOME\openclaw-admin-suite`
- 进入 `openclaw-web-panel`
- 安装依赖
- 构建前端
- 用 `nssm` 注册 Windows 服务
- 立即启动

默认服务名：

```text
OpenClawWebPanel
```

## 远程访问地址

默认端口：

```text
1893
```

访问方式：

```text
http://服务器IP:1893
```

## 登录用户名和密码

部署时通过环境变量设置：

- `OPENCLAW_WEB_PANEL_USERNAME`
- `OPENCLAW_WEB_PANEL_PASSWORD`

如果你不传，脚本会使用默认值：

```text
用户名：admin
密码：change-this-password
```

正式部署时，请一定改成自己的强密码。

## 一键更新并重启

### Linux

```bash
cd ~/openclaw-admin-suite/openclaw-web-panel
chmod +x ./server/update-panel-service.sh
./server/update-panel-service.sh
```

### Windows

```powershell
cd $HOME\openclaw-admin-suite\openclaw-web-panel
powershell -ExecutionPolicy Bypass -File .\scripts\update-panel-service.ps1
```

## 一键卸载服务

### Linux

```bash
cd ~/openclaw-admin-suite/openclaw-web-panel
chmod +x ./server/uninstall-panel-service.sh
./server/uninstall-panel-service.sh
```

如果连仓库目录也一起删除：

```bash
REMOVE_REPO=1 ./server/uninstall-panel-service.sh
```

### Windows

```powershell
cd $HOME\openclaw-admin-suite\openclaw-web-panel
powershell -ExecutionPolicy Bypass -File .\scripts\uninstall-panel-service.ps1
```

如果连仓库目录也一起删除：

```powershell
powershell -ExecutionPolicy Bypass -File .\scripts\uninstall-panel-service.ps1 -RemoveRepo
```

## 查看服务状态

### Linux

```bash
sudo systemctl status openclaw-web-panel
```

查看日志：

```bash
journalctl -u openclaw-web-panel -f
```

### Windows

```powershell
nssm status OpenClawWebPanel
```

## 相关脚本

部署相关脚本：

- `server/deploy-from-gitee.sh`
- `server/deploy-from-gitee.ps1`
- `server/install-panel-service.sh`
- `server/install-panel-service.ps1`
- `server/update-panel-service.sh`
- `server/update-panel-service.ps1`
- `server/uninstall-panel-service.sh`
- `server/uninstall-panel-service.ps1`

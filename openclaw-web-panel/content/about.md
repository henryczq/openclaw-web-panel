# OpenClaw Web 管理面板

OpenClaw Web Panel 是 OpenClaw 的浏览器端配置控制台，用来集中管理当前环境的核心配置。

## 主要功能

- 管理飞书、QQ、企业微信、个人微信等渠道配置
- 维护 AI Provider、模型列表以及默认模型设置
- 编辑当前环境对应的 `openclaw.json`
- 在本地环境和远程副本环境之间切换
- 查看插件信息，并执行常见的宿主机侧操作

## 使用说明

- 左下角环境状态会显示当前正在编辑的配置环境和配置文件路径
- 各个配置页面读写的都是当前激活环境对应的 `openclaw.json`
- 页面里的宿主机操作会直接在当前启动 Web Panel 服务的机器上执行
- 如果当前使用的是远程副本环境，建议先拉取配置，编辑完成后再确认推送

## 相关项目

- OpenClaw: https://github.com/openclaw/openclaw
- github地址: https://github.com/henryczq/openclaw-web-panel.git

## 作者
振振公子，一个AI爱好者
| 序号 | 名称 | 插件名称 | 源码地址 | 后台配置地址 | 安装命令
|------|------|----------|----------|--------------|
| 1 | 飞书 | @larksuite/openclaw-lark | [GitHub](https://github.com/larksuite/openclaw-lark.git) | [飞书开放平台](https://open.feishu.cn/app?lang=zh-CN) | npx -y @larksuite/openclaw-lark-tools install
| 2 | 钉钉 | @dingtalk-real-ai/dingtalk-connector | [GitHub](https://github.com/DingTalk-Real-AI/dingtalk-openclaw-connector.git) | [钉钉开放平台](https://open-dev.dingtalk.com/fe/app) |
| 3 | QQ | @tencent-connect/openclaw-qqbot | [GitHub](https://github.com/tencent-connect/openclaw-qqbot.git) | [QQ 开放平台](https://q.qq.com/qqbot/openclaw/index.html) |
| 4 | 个人微信 | @tencent-weixin/openclaw-weixin | [NPM](https://www.npmjs.com/package/@tencent-weixin/openclaw-weixin) | 暂无 |
| 5 | 微信公众号 | @openclaw-china/wechat-mp | [文档](https://github.com/BytePioneer-AI/openclaw-china/blob/main/doc/guides/wechat-mp/configuration.md) | [微信开放平台](https://developers.weixin.qq.com/console/index?tab1=business&tab2=dev) |
| 6 | 企业微信机器人 | @wecom/wecom-openclaw-plugin | [GitHub](https://github.com/WecomTeam/wecom-openclaw-plugin.git) | [企业微信后台](https://work.weixin.qq.com/wework_admin/frame#/aiHelper/list?tab=manage) | npx -y @wecom/wecom-openclaw-cli install
| 7 | 企业微信应用 | @openclaw-china/wecom-app | [文档](https://github.com/BytePioneer-AI/openclaw-china/blob/main/doc/guides/wecom-app/configuration.md) | [企业微信后台](https://work.weixin.qq.com/wework_admin/frame#/apps) |
| 8 | 企业微信客服 | @openclaw-china/wecom-kf | [文档](https://github.com/BytePioneer-AI/openclaw-china/blob/main/doc/guides/wecom-kf/configuration.md) | [企业微信后台](https://work.weixin.qq.com/wework_admin/frame#/app/servicer) |

飞书默认配置现已统一写入 `channels.feishu.accounts.default.*`，命名账号继续使用 `channels.feishu.accounts.<accountId>.*`。

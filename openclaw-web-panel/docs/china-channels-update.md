# 飞书更新：
## 安装升级脚本
npm install -g @larksuite/openclaw-lark-tools

## 升级
feishu-plugin-onboard update

## 日志输出示例:
feishu-plugin-onboard update
Starting update process...
Cleaning up configuration...
Uninstalling old plugin version...
15:42:18 [plugins] openclaw-weixin failed to load from /root/.openclaw/extensions/openclaw-weixin/index.ts: Error: Cannot find module 'openclaw/plugin-sdk'
Require stack:
- /root/.openclaw/extensions/openclaw-weixin/index.ts
15:42:18 [plugins] wecom-openclaw-plugin failed to load from /root/.openclaw/extensions/wecom-openclaw-plugin/dist/index.esm.js: Error: Cannot find module 'openclaw/plugin-sdk'
Require stack:
- /root/.openclaw/extensions/wecom-openclaw-plugin/dist/index.esm.js

🦞 OpenClaw 2026.3.23-2 (7ffe7e4) — Your second brain, except this one actually remembers where you left things.

Plugin: @larksuite/openclaw-lark (openclaw-lark)
Will remove: install record, directory: ~/.openclaw/extensions/openclaw-lark
Config overwrite: /root/.openclaw/openclaw.json (sha256 6dbf3ef83d6bccae7c86a20e5420be794136d9984fc562a423f266aea5a73a09 -> 17fb46a0792a096bcbed6e86c46350f191cd1807a6d75d92a9910bf1a2381787, backup=/root/.openclaw/openclaw.json.bak)
Uninstalled plugin "openclaw-lark". Removed: install record, directory.
Restart the gateway to apply changes.
Resolving compatible version...
OpenClaw 2026.3.23 is compatible with openclaw-lark 2026.3.25
Installing new version...
Packing @larksuite/openclaw-lark@2026.3.25 locally...
Installing plugin from local package...
15:42:25 [plugins] openclaw-weixin failed to load from /root/.openclaw/extensions/openclaw-weixin/index.ts: Error: Cannot find module 'openclaw/plugin-sdk'
Require stack:
- /root/.openclaw/extensions/openclaw-weixin/index.ts
15:42:25 [plugins] wecom-openclaw-plugin failed to load from /root/.openclaw/extensions/wecom-openclaw-plugin/dist/index.esm.js: Error: Cannot find module 'openclaw/plugin-sdk'
Require stack:
- /root/.openclaw/extensions/wecom-openclaw-plugin/dist/index.esm.js

🦞 OpenClaw 2026.3.23-2 (7ffe7e4) — I can grep it, git blame it, and gently roast it—pick your coping mechanism.

Extracting /tmp/openclaw-lark-c0nkrh/larksuite-openclaw-lark-2026.3.25.tgz…
Plugin manifest id "openclaw-lark" differs from npm package name "@larksuite/openclaw-lark"; using manifest id as the config key.
WARNING: Plugin "openclaw-lark" contains dangerous code patterns: Environment variable access combined with network send — possible credential harvesting (/tmp/openclaw-plugin-pVajYu/extract/package/src/tools/mcp/shared.js:105); Shell command execution detected (child_process) (/tmp/openclaw-plugin-pVajYu/extract/package/src/core/token-store.js:60); Shell command execution detected (child_process) (/tmp/openclaw-plugin-pVajYu/extract/package/bin/openclaw-lark.js:31)
Installing to /root/.openclaw/extensions/openclaw-lark…
Installing plugin dependencies…
15:44:23 [plugins] feishu_chat: Registered feishu_chat, feishu_chat_members
15:44:23 [plugins] feishu_im: Registered feishu_im_user_message, feishu_im_user_fetch_resource, feishu_im_user_get_messages, feishu_im_user_get_thread_messages, feishu_im_user_search_messages
15:44:23 [plugins] feishu_search: Registered feishu_search_doc_wiki
15:44:23 [plugins] feishu_drive: Registered feishu_drive_file, feishu_doc_comments, feishu_doc_media
15:44:23 [plugins] feishu_wiki: Registered feishu_wiki_space, feishu_wiki_space_node
15:44:23 [plugins] feishu_sheets: Registered feishu_sheet
15:44:23 [plugins] feishu_im: Registered feishu_im_bot_image
15:44:23 [plugins] Registered all OAPI tools (calendar, task, bitable, search, drive, wiki, sheets, im)
15:44:23 [plugins] feishu_doc: Registered feishu_fetch_doc, feishu_create_doc, feishu_update_doc
15:44:23 [plugins] feishu_oauth: Registered feishu_oauth tool
15:44:23 [plugins] feishu_oauth_batch_auth: Registered feishu_oauth_batch_auth tool
15:44:23 [plugins] openclaw-weixin failed to load from /root/.openclaw/extensions/openclaw-weixin/index.ts: Error: Cannot find module 'openclaw/plugin-sdk'
Require stack:
- /root/.openclaw/extensions/openclaw-weixin/index.ts
15:44:23 [plugins] wecom-openclaw-plugin failed to load from /root/.openclaw/extensions/wecom-openclaw-plugin/dist/index.esm.js: Error: Cannot find module 'openclaw/plugin-sdk'
Require stack:
- /root/.openclaw/extensions/wecom-openclaw-plugin/dist/index.esm.js
Config overwrite: /root/.openclaw/openclaw.json (sha256 17fb46a0792a096bcbed6e86c46350f191cd1807a6d75d92a9910bf1a2381787 -> 34d0b7c9722ce8725af10daed4fb48090aacfc61d94937d5ca1c37430c1d5aa6, backup=/root/.openclaw/openclaw.json.bak)
Installed plugin: openclaw-lark
Restart the gateway to load plugins.
Running diagnostic checks...
All checks passed!
Update complete! New version: 2026.3.25

# QQ机器人

## Uninstall old plugins (skip if first install)
openclaw plugins uninstall qqbot
openclaw plugins uninstall openclaw-qqbot

## Install latest
openclaw plugins install @tencent-connect/openclaw-qqbot@latest

openclaw plugins install @tencent-connect/openclaw-qqbot@latest
00:10:42 [plugins] feishu_doc: Registered feishu_doc, feishu_app_scopes
00:10:42 [plugins] feishu_chat: Registered feishu_chat tool
00:10:42 [plugins] feishu_wiki: Registered feishu_wiki tool
00:10:42 [plugins] feishu_drive: Registered feishu_drive tool
00:10:42 [plugins] feishu_bitable: Registered bitable tools

openclaw plugins install @tencent-connect/openclaw-qqbot@latest
00:42:11 [plugins] feishu_doc: Registered feishu_doc, feishu_app_scopes
00:42:11 [plugins] feishu_chat: Registered feishu_chat tool
00:42:11 [plugins] feishu_wiki: Registered feishu_wiki tool
00:42:11 [plugins] feishu_drive: Registered feishu_drive tool
00:42:11 [plugins] feishu_bitable: Registered bitable tools

🦞 OpenClaw 2026.3.23-2 (7ffe7e4) — I've seen your commit messages. We'll work on that together.

Resolving clawhub:@tencent-connect/openclaw-qqbot@latest…
Downloading @tencent-connect/openclaw-qqbot@latest…
Extracting C:\Users\ADMINI~1\AppData\Local\Temp\openclaw-npm-pack-56vKuA\tencent-connect-openclaw-qqbot-1.6.6.tgz…
Plugin manifest id "openclaw-qqbot" differs from npm package name "@tencent-connect/openclaw-qqbot"; using manifest id as the config key.
WARNING: Plugin "openclaw-qqbot" contains dangerous code patterns: Environment variable access combined with network send — possible credential harvesting (C:\Users\ADMINI~1\AppData\Local\Temp\openclaw-plugin-vO2rFV\extract\package\src\gateway.ts:199); Shell command execution detected (child_process) (C:\Users\ADMINI~1\AppData\Local\Temp\openclaw-plugin-vO2rFV\extract\package\src\slash-commands.ts:37); Shell command execution detected (child_process) (C:\Users\ADMINI~1\AppData\Local\Temp\openclaw-plugin-vO2rFV\extract\package\src\utils\audio-convert.ts:686); Shell command execution detected (child_process) (C:\Users\ADMINI~1\AppData\Local\Temp\openclaw-plugin-vO2rFV\extract\package\src\utils\platform.ts:305); Shell command execution detected (child_process) (C:\Users\ADMINI~1\AppData\Local\Temp\openclaw-plugin-vO2rFV\extract\package\scripts\link-sdk-core.cjs:39); Shell command execution detected (child_process) (C:\Users\ADMINI~1\AppData\Local\Temp\openclaw-plugin-vO2rFV\extract\package\scripts\postinstall-link-sdk.js:43); Environment variable access combined with network send — possible credential harvesting (C:\Users\ADMINI~1\AppData\Local\Temp\openclaw-plugin-vO2rFV\extract\package\scripts\proactive-api-server.ts:37); Environment variable access combined with network send — possible credential harvesting (C:\Users\ADMINI~1\AppData\Local\Temp\openclaw-plugin-vO2rFV\extract\package\dist\src\gateway.js:153); Shell command execution detected (child_process) (C:\Users\ADMINI~1\AppData\Local\Temp\openclaw-plugin-vO2rFV\extract\package\dist\src\slash-commands.js:34); Shell command execution detected (child_process) (C:\Users\ADMINI~1\AppData\Local\Temp\openclaw-plugin-vO2rFV\extract\package\dist\src\utils\audio-convert.js:592); Shell command execution detected (child_process) (C:\Users\ADMINI~1\AppData\Local\Temp\openclaw-plugin-vO2rFV\extract\package\dist\src\utils\platform.js:287); Shell command execution detected (child_process) (C:\Users\ADMINI~1\AppData\Local\Temp\openclaw-plugin-vO2rFV\extract\package\bin\qqbot-cli.js:125)
Installing to C:\Users\Administrator\.openclaw\extensions\openclaw-qqbot…
Installing plugin dependencies…
00:43:02 [plugins] feishu_doc: Registered feishu_doc, feishu_app_scopes
00:43:02 [plugins] feishu_chat: Registered feishu_chat tool
00:43:02 [plugins] feishu_wiki: Registered feishu_wiki tool
00:43:02 [plugins] feishu_drive: Registered feishu_drive tool
00:43:02 [plugins] feishu_bitable: Registered bitable tools
[qqbot-channel-api] No QQBot accounts configured, skipping
[qqbot-remind] Registered QQBot remind tool
Config overwrite: C:\Users\Administrator\.openclaw\openclaw.json (sha256 1726d87437b9b204883847d7740769cf7c0331216ee9ae012ce1790fc803a0ce -> 7ec15e424cd05fde8dc980ebe65fd923f3bd28f498a803b9d6905ea7bc61fcea, backup=C:\Users\Administrator\.openclaw\openclaw.json.bak)
Installed plugin: openclaw-qqbot
Restart the gateway to load plugins.
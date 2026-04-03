import type { ConfigDiagnosticsApi, DiagnosticDefinition } from './config-diagnostics-shared.js';
import {
  checkDingtalk,
  checkFeishu,
  checkFeishuPluginConflict,
  checkQq,
  checkWechatMp,
  checkWecomApp,
  checkWecomBot,
  checkWecomKf,
  checkWeixin,
} from './config-diagnostics-channel-checks.js';
import { checkAgents, checkAiModels, checkGateway } from './config-diagnostics-system-checks.js';

export function createDiagnosticDefinitions(api: ConfigDiagnosticsApi): DiagnosticDefinition[] {
  const base = [
    { id: 'ai-models', scope: 'ai', title: 'AI 模型', description: '检查服务商、模型和默认模型是否完整。' },
    { id: 'channel-feishu', scope: 'channels', title: '飞书 / Lark', description: '检查插件状态和账号配置。' },
    { id: 'channel-feishu-plugin-conflict', scope: 'channels', title: '飞书插件冲突', description: '检查内置插件与官方插件是否冲突。' },
    { id: 'channel-dingtalk', scope: 'channels', title: '钉钉', description: '检查插件状态和应用凭据。' },
    { id: 'channel-qqbot', scope: 'channels', title: 'QQ Bot', description: '检查插件状态和账号凭据。' },
    { id: 'channel-wechat-mp', scope: 'channels', title: '微信公众号', description: '检查插件状态和消息配置。' },
    { id: 'channel-wecom', scope: 'channels', title: '企业微信机器人', description: '检查插件状态和机器人配置。' },
    { id: 'channel-wecom-app', scope: 'channels', title: '企业微信应用', description: '检查插件状态和应用配置。' },
    { id: 'channel-wecom-kf', scope: 'channels', title: '企业微信客服', description: '检查插件状态和客服配置。' },
    { id: 'channel-weixin', scope: 'channels', title: '个人微信', description: '检查插件状态和基础配置。' },
    { id: 'agents', scope: 'agents', title: '代理（Agent）', description: '检查默认模型、工作空间和路由绑定。' },
    { id: 'gateway', scope: 'gateway', title: 'Gateway', description: '检查 CLI、Gateway、配置路径和网关设置。' },
  ] as const;

  const definitions: DiagnosticDefinition[] = base.map((item) => ({
    ...item,
    run: async () => {
      throw new Error(`缺少检测执行器：${item.id}`);
    },
  }));

  definitions[0].run = (context) => checkAiModels(definitions[0], api, context);
  definitions[1].run = (context) => checkFeishu(definitions[1], api, context);
  definitions[2].run = () => checkFeishuPluginConflict(definitions[2], api);
  definitions[3].run = (context) => checkDingtalk(definitions[3], api, context);
  definitions[4].run = (context) => checkQq(definitions[4], api, context);
  definitions[5].run = (context) => checkWechatMp(definitions[5], api, context);
  definitions[6].run = (context) => checkWecomBot(definitions[6], api, context);
  definitions[7].run = (context) => checkWecomApp(definitions[7], api, context);
  definitions[8].run = (context) => checkWecomKf(definitions[8], api, context);
  definitions[9].run = (context) => checkWeixin(definitions[9], api, context);
  definitions[10].run = (context) => checkAgents(definitions[10], api, context);
  definitions[11].run = (context) => checkGateway(definitions[11], api, context);

  return definitions;
}

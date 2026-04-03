import type { PolicyOption } from '@openclaw-web-panel/admin-contract';
import type { DescribedSelectOption } from '../shared/describedSelect.js';

const FEISHU_POLICY_DESCRIPTION_MAP = {
  connectionMode: {
    websocket: '通过 WebSocket 实时接收飞书事件，实时性最好，通常优先推荐。',
    webhook: '通过 HTTP Webhook 接收飞书回调，需要网关能被飞书服务器访问到。',
  },
  dmPolicy: {
    open: '任何私聊用户都可以直接触发机器人。',
    pairing: '只有已完成配对的用户才能私聊触发机器人。',
    allowlist: '只有允许名单里的用户才能私聊触发机器人。',
    disabled: '完全关闭私聊消息处理。',
  },
  groupPolicy: {
    open: '机器人可以在所有群里响应消息。',
    allowlist: '只有允许名单里的群才会触发机器人。',
    disabled: '完全关闭群聊消息处理。',
  },
  replyMode: {
    auto: '由系统按当前能力自动选择最合适的回复方式。',
    static: '按普通静态消息发送，不走流式回复。',
    streaming: '优先以流式方式分段输出回复。',
  },
  chunkMode: {
    newline: '按换行拆分长回复，适合手动控制分段。',
    paragraph: '按段落拆分长回复，通常更自然。',
    none: '不拆分，尽量作为一整条消息发送。',
  },
} as const;

export const FEISHU_FIELD_DESCRIPTIONS = {
  enabled: '关闭后会保留配置，但飞书渠道不会继续接收和处理消息。',
  botName: '统一的账号显示名称。界面只填写这一项，但保存时会同时兼容写入 name 和 botName。',
  appId: '飞书应用的 App ID。默认配置里如果填写，App ID 和 App Secret 需要成对出现。',
  appSecret: '飞书应用的 App Secret，用于校验应用身份。',
  domain: '中国站通常填 feishu，国际站或 Lark 环境通常填 lark。',
  connectionMode: '决定飞书事件是通过 WebSocket 还是 Webhook 接入。',
  dmPolicy: '控制机器人是否响应私聊，以及需要满足什么授权条件。',
  groupPolicy: '控制机器人是否响应群聊，以及群聊是否需要进入允许名单。',
  replyMode: '控制机器人输出回复时采用哪种发送模式。',
  chunkMode: '控制长回复拆分成多条消息时的切分规则。',
  threadSession: '开启后会按飞书线程隔离会话上下文，同一群不同线程互不影响。',
  requireMention: '开启后，群里必须显式 @ 机器人才能触发回复。',
  streaming: '开启后允许流式输出回复内容。',
  blockStreaming: '开启后会按块推送流式内容，视觉上更稳定，但实时感略弱。',
  configWrites: '允许插件在运行过程中回写部分配置状态。',
  allowFrom: '只在私聊策略为 allowlist 时生效，可填写用户 ID 或通配符 *。',
  groupAllowFrom: '只在群聊策略为 allowlist 时生效，用来限定允许触发的群。',
} as const;

export function getFeishuPolicyOptions(
  kind: keyof typeof FEISHU_POLICY_DESCRIPTION_MAP,
  options: PolicyOption[],
): DescribedSelectOption[] {
  const descriptionMap = FEISHU_POLICY_DESCRIPTION_MAP[kind];

  return options.map((option) => ({
    value: option.value,
    label: option.label,
    description: descriptionMap[option.value as keyof typeof descriptionMap] || option.description,
    disabled: false,
  }));
}

import type { DescribedSelectOption } from '../shared/describedSelect.js';

export const WECHAT_MP_MESSAGE_MODE_OPTIONS: DescribedSelectOption[] = [
  { value: 'safe', label: 'safe', description: '加密模式，推荐正式环境使用。' },
  { value: 'compat', label: 'compat', description: '兼容模式，同时兼容明文与加密。' },
  { value: 'plain', label: 'plain', description: '明文模式，联调简单，但安全性较弱。' },
];

export const WECHAT_MP_REPLY_MODE_OPTIONS: DescribedSelectOption[] = [
  { value: 'passive', label: 'passive', description: '走 5 秒内被动回复，配置简单。' },
  { value: 'active', label: 'active', description: '走客服 API 主动发送，需要 appSecret。' },
];

export const WECHAT_MP_ACTIVE_DELIVERY_OPTIONS: DescribedSelectOption[] = [
  { value: 'split', label: 'split', description: '把流式内容拆成多条主动消息发送。' },
  { value: 'merged', label: 'merged', description: '合并成一条最终消息再主动发送。' },
];

export const WECHAT_MP_DM_POLICY_OPTIONS: DescribedSelectOption[] = [
  { value: 'open', label: 'open', description: '允许所有用户直接触发。' },
  { value: 'pairing', label: 'pairing', description: '仅允许已配对用户触发。' },
  { value: 'allowlist', label: 'allowlist', description: '仅 allowFrom 白名单用户可触发。' },
  { value: 'disabled', label: 'disabled', description: '完全关闭消息接入。' },
];

export const WECHAT_MP_FIELD_DESCRIPTIONS = {
  enabled: '关闭后保留配置，但当前公众号渠道不会继续工作。',
  defaultAccount: '主动发送消息时，默认使用的公众号账号。',
  name: '界面内的显示名称，不影响公众号真实标识。',
  appId: '微信公众号 AppID。',
  appSecret: '微信公众号 AppSecret，主动发送消息时必填。',
  token: '公众号服务器配置里的 Token。',
  encodingAESKey: '消息加解密密钥。safe 或 compat 模式时需要。',
  webhookPath: '网关接收公众号回调的路径，需要和公众号后台保持一致。',
  messageMode: '消息加解密模式。',
  replyMode: '回复模式，决定使用被动回复还是主动客服消息。',
  activeDeliveryMode: '当 replyMode=active 时，控制流式内容的发送方式。',
  renderMarkdown: '关闭后将尽量保留 Markdown 原文，不做公众号文本归一化。',
  welcomeText: '关注后的欢迎语。',
  dmPolicy: '控制用户消息接入的授权策略。',
  allowFromText: '在 allowlist 策略下填写允许的 openid 列表。',
  retryMaxRetries: '主动发送失败后的最大重试次数。',
  retryInitialDelay: '首次重试前的等待时间，单位毫秒。',
  retryMaxDelay: '重试等待的最大时长，单位毫秒。',
  retryBackoffMultiplier: '每次重试的退避倍数。',
  asrEnabled: '开启后可对语音消息做自动转写。',
  asrAppId: '腾讯云 ASR 的 AppId。',
  asrSecretId: '腾讯云 ASR 的 SecretId。',
  asrSecretKey: '腾讯云 ASR 的 SecretKey。',
  asrEngineType: 'ASR 引擎类型，例如 16k_zh。',
  asrTimeoutMs: '单次 ASR 请求超时时间，单位毫秒。',
  accountId: '命名账号 ID，会写入 channels.wechat-mp.accounts.<accountId>。',
} as const;

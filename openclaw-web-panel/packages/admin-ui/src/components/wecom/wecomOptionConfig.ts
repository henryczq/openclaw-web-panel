import type { DescribedSelectOption } from '../shared/describedSelect.js';

export const WECOM_DM_POLICY_OPTIONS: DescribedSelectOption[] = [
  { value: 'open', label: 'open', description: '任何私聊用户都可以直接触发机器人。' },
  { value: 'pairing', label: 'pairing', description: '只有已配对用户才能触发机器人。' },
  { value: 'allowlist', label: 'allowlist', description: '只有允许名单里的用户才能触发机器人。' },
  { value: 'disabled', label: 'disabled', description: '完全关闭私聊消息处理。' },
];

export const WECOM_GROUP_POLICY_OPTIONS: DescribedSelectOption[] = [
  { value: 'open', label: 'open', description: '所有群聊都可以触发机器人。' },
  { value: 'allowlist', label: 'allowlist', description: '只有允许名单里的群聊才会触发机器人。' },
  { value: 'disabled', label: 'disabled', description: '完全关闭群聊消息处理。' },
];

export const WECOM_VOICE_TRANSCODE_OPTIONS: DescribedSelectOption[] = [
  { value: 'amr', label: 'amr', description: '将语音优先转成 AMR，兼容性最好，适合企业微信语音场景。' },
];

export const WECOM_FIELD_DESCRIPTIONS = {
  enabled: '关闭后会保留配置，但当前企业微信渠道或账号不会继续参与运行。',
  name: '仅用于面板里区分配置，不影响企业微信真实账号标识。',
  defaultAccount: '当系统需要主动发信，且没有显式指定账号时，默认使用这里选中的账号。',
  requireMention: '开启后，群里必须显式 @ 机器人后才会触发回复。',
  websocketUrl: '企业微信机器人长连接地址。普通场景建议保持官方默认值。',
  botId: '企业微信机器人 Bot ID。',
  secret: '企业微信机器人 Secret，用于接口鉴权。',
  dmPolicy: '控制机器人是否响应私聊，以及需要满足什么授权条件。',
  groupPolicy: '控制机器人是否响应群聊，以及群聊是否需要进入允许名单。',
  allowFromText: '只有在 allowlist 策略下才会生效，可填用户 ID，支持换行或逗号分隔。',
  groupAllowFromText: '只有在群聊策略为 allowlist 时才会生效，可填群 ID，支持换行或逗号分隔。',
  mediaLocalRootsText: '限制机器人只允许访问这些本地目录中的媒体文件，降低误读取风险。',
  sendThinkingMessage: '开启后，机器人处理较慢时会先发一条“思考中”提示。',
  corpId: '企业微信 Corp ID，用于标识企业主体。',
  corpSecret: '企业微信应用或客服主动发信使用的密钥。',
  agentId: '企业微信应用 Agent ID（应用 ID），对应具体应用。',
  apiBaseUrl: '企业微信开放平台 API 地址。只有你接了代理或自定义网关时才需要修改。',
  receiveId: '消息解密或回调校验时使用的接收标识，按插件支持情况选填。',
  webhookPath: '本地网关接收企业微信回调的路径，改动后需要同步到企业微信后台。',
  token: '企业微信回调 Token，用于校验请求来源。',
  encodingAESKey: '企业微信回调加解密密钥，用于解密消息体。',
  openKfId: '企业微信客服账号 ID，也就是 open_kfid。',
  welcomeText: '可选欢迎语，消息进入会话时会优先发送。',
  maxFileSizeMB: '限制机器人接收或处理文件时允许的最大体积。',
  inboundMediaEnabled: '开启后会把入站媒体文件保存到本地目录。',
  inboundMediaDir: '企业微信入站媒体文件落盘目录。',
  inboundMediaMaxBytes: '限制单个入站媒体文件允许保存的最大字节数。',
  inboundMediaKeepDays: '入站媒体文件在本地保留的天数。',
  voiceTranscodeEnabled: '开启后会先把收到的语音消息转成更适合后续处理的格式。',
  voiceTranscodePrefer: '收到语音后优先转换成哪种格式再做后续处理。',
  asrEnabled: '开启后会尝试对语音消息做语音识别。',
  asrAppId: '语音识别服务 App ID。',
  asrSecretId: '语音识别服务 Secret ID。',
  asrSecretKey: '语音识别服务 Secret Key。',
  asrEngineType: '语音识别服务引擎类型，按你接入的 ASR 服务商要求填写。',
  asrTimeoutMs: '单次 ASR 请求允许等待的超时时间。',
} as const;

import type { DescribedSelectOption } from '../shared/describedSelect.js';

export const DINGTALK_DM_POLICY_OPTIONS: DescribedSelectOption[] = [
  { value: 'open', label: 'open', description: '任何私聊用户都可以直接触发机器人。' },
  { value: 'pairing', label: 'pairing', description: '仅允许已配对用户触发，适合逐个授权。' },
  { value: 'allowlist', label: 'allowlist', description: '只有 allowFrom 名单中的用户才能触发。' },
];

export const DINGTALK_GROUP_POLICY_OPTIONS: DescribedSelectOption[] = [
  { value: 'open', label: 'open', description: '群内成员可触发机器人，通常还会结合 @ 机制。' },
  { value: 'allowlist', label: 'allowlist', description: '只有 groupAllowFrom 名单内的群会触发。' },
  { value: 'disabled', label: 'disabled', description: '完全关闭群聊触发。' },
];

export const DINGTALK_GROUP_SESSION_SCOPE_OPTIONS: DescribedSelectOption[] = [
  { value: 'group', label: 'group', description: '同一个群共享一个会话。' },
  { value: 'group_sender', label: 'group_sender', description: '同群中每个成员拥有独立会话。' },
];

export const DINGTALK_FIELD_DESCRIPTIONS = {
  defaultAccount: '当存在多个命名账号时，主动发送消息默认使用这里选中的账号。',
  enabled: '关闭后保留配置，但当前钉钉渠道不会继续运行。',
  clientId: '钉钉应用 AppKey，也就是插件里的 clientId。',
  clientSecret: '钉钉应用 AppSecret。若你使用密钥引用对象，留空保存不会覆盖现有值。',
  enableMediaUpload: '允许把本地媒体文件上传到钉钉。',
  systemPrompt: '附加给当前账号的默认系统提示词。',
  dmPolicy: '控制私聊消息的接入策略。',
  allowFromText: '仅在 allowlist 策略下生效，可填写多个钉钉用户 ID。',
  groupPolicy: '控制群聊消息是否触发，以及是否启用群白名单。',
  groupAllowFromText: '仅在群策略为 allowlist 时生效，可填写群 conversationId。',
  requireMention: '开启后，群里必须显式 @ 机器人才能触发回复。',
  separateSessionByConversation: '按单聊、群聊、不同群拆分会话。',
  groupSessionScope: '群聊拆分会话时，按群共享还是按群成员独立。',
  sharedMemoryAcrossConversations: '开启后，多个会话之间共享记忆。',
  historyLimit: '群聊上下文保留条数。',
  dmHistoryLimit: '私聊上下文保留条数。',
  textChunkLimit: '单次发送文本的切分上限。',
  mediaMaxMb: '允许处理的媒体大小上限，单位 MB。',
  typingIndicator: '发送处理中提示，提高用户等待时的反馈。',
  resolveSenderNames: '尽量解析发送者昵称，便于上下文显示。',
  asyncMode: '异步模式会先回一条回执，再在后台继续处理。',
  ackText: '开启异步模式后的确认回执文案。',
  endpoint: '仅在自定义钉钉接入端点时填写。',
  debug: '打开后会输出更多调试日志。',
  toolsDocs: '是否允许文档相关工具能力。',
  toolsMedia: '是否允许媒体相关工具能力。',
  accountName: '仅用于多账号管理界面的显示名称。',
} as const;

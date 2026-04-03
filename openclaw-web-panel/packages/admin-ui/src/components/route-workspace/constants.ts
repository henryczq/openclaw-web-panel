import type { PeerKind, RuleKind } from './types.js';

export const RULE_OPTIONS: Array<{ value: RuleKind; label: string; description: string }> = [
  { value: 'account', label: '账号默认路由', description: '某个账号收到的消息默认进入哪个代理（Agent）。' },
  { value: 'direct', label: '指定私聊用户', description: '覆盖某个账号下指定私聊用户的默认路由。' },
  { value: 'group', label: '指定群聊', description: '覆盖某个账号下指定群聊的默认路由。' },
  { value: 'channel', label: '指定频道/群组', description: '覆盖某个账号下指定频道或群组的默认路由。' },
];

export const PEER_META: Record<PeerKind, { label: string; color: string; inputLabel: string; placeholder: string }> = {
  direct: {
    label: '私聊用户',
    color: 'cyan',
    inputLabel: '私聊用户 ID',
    placeholder: '例如：ou_owner_user',
  },
  group: {
    label: '群聊',
    color: 'geekblue',
    inputLabel: '群聊 ID',
    placeholder: '例如：oc_support_group_123',
  },
  channel: {
    label: '频道/群组',
    color: 'purple',
    inputLabel: '频道/群组 ID',
    placeholder: '例如：channel_ops_room',
  },
};

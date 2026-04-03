import { Space, Tag, Typography } from 'antd';
import { PEER_META } from './constants.js';
import type { RoutePeer, RouteWorkspaceAgent, RouteWorkspaceBinding, WorkspaceRecord } from './types.js';
import { getAgentLabel, getModelDisplay, getModelTag, getWorkspaceDisplay, getWorkspaceTag } from './utils.js';

const { Text } = Typography;

export type KnownAccountLabelResolver = (channelId: string, accountId: string) => string | undefined;

export function renderWorkspace(record: WorkspaceRecord) {
  return (
    <Space direction="vertical" size={0}>
      <Text>{getWorkspaceDisplay(record)}</Text>
      {getWorkspaceTag(record.workspaceSource)}
    </Space>
  );
}

export function renderModel(record: WorkspaceRecord) {
  return (
    <Space direction="vertical" size={0}>
      <Text>{getModelDisplay(record)}</Text>
      {getModelTag(record.modelSource)}
    </Space>
  );
}

export function renderAgentForBinding(record: RouteWorkspaceBinding) {
  return (
    <Space direction="vertical" size={0}>
      <Space wrap>
        <Text strong>{record.agentName || record.agentId}</Text>
        {record.agentName ? <Text type="secondary">({record.agentId})</Text> : null}
      </Space>
      <Space wrap>
        {record.isDefaultAgent ? <Tag color="gold">默认代理</Tag> : null}
        {record.agentExists ? null : <Tag color="error">未建档</Tag>}
      </Space>
    </Space>
  );
}

export function renderAgentForAgentTable(record: RouteWorkspaceAgent) {
  return (
    <Space wrap>
      <Text strong>{record.agentId}</Text>
      {record.isDefault ? <Tag color="gold">默认</Tag> : null}
      {record.exists ? null : <Tag color="error">未建档</Tag>}
    </Space>
  );
}

export function renderAccountScope(
  record: RouteWorkspaceBinding,
  getKnownAccountLabel: KnownAccountLabelResolver,
) {
  const label =
    record.accountMode === 'named' ? getKnownAccountLabel(record.channelId, record.accountId) : undefined;
  return (
    <Space direction="vertical" size={0}>
      <Space wrap>
        {record.accountMode === 'any' ? (
          <Tag color="purple">全部账号</Tag>
        ) : record.accountMode === 'default' ? (
          <Tag color="blue">default</Tag>
        ) : (
          <Tag color="cyan">{record.accountId}</Tag>
        )}
        {record.accountMode === 'named' ? <Text>{label || record.accountId}</Text> : null}
        {record.accountMode === 'default' && record.accountSpecified === false ? <Tag>旧规则</Tag> : null}
      </Space>
      {record.accountMode === 'default' && record.accountSpecified === false ? (
        <Text type="secondary">配置里未显式写 accountId，当前按默认账号生效</Text>
      ) : null}
    </Space>
  );
}

export function renderPeer(peer?: RoutePeer) {
  if (!peer) {
    return <Text type="secondary">全部消息</Text>;
  }
  return (
    <Space direction="vertical" size={0}>
      <Tag color={PEER_META[peer.kind].color}>{PEER_META[peer.kind].label}</Tag>
      <Text code>{peer.id}</Text>
    </Space>
  );
}

export function renderBindingSummary(
  record: RouteWorkspaceBinding,
  getKnownAccountLabel: KnownAccountLabelResolver,
) {
  const accountText =
    record.accountMode === 'any'
      ? '全部账号 (*)'
      : record.accountMode === 'default'
        ? '默认账号 (default)'
        : getKnownAccountLabel(record.channelId, record.accountId) || `${record.accountId} 账号`;
  const base = record.peer
    ? `${record.channelId} / ${accountText} / ${PEER_META[record.peer.kind].label} ${record.peer.id}`
    : `${record.channelId} / ${accountText}`;

  return (
    <Space direction="vertical" size={0}>
      <Text>
        {record.peer
          ? `${base} 命中后进入 ${getAgentLabel(record.agentId, record.agentName)}`
          : `${base} 收到的消息默认进入 ${getAgentLabel(record.agentId, record.agentName)}`}
      </Text>
      <Text type="secondary">
        {record.peer ? '这条规则会覆盖所属账号的默认路由。' : '这是该账号收到消息时的默认去向。'}
      </Text>
    </Space>
  );
}

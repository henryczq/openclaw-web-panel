import { EditOutlined } from '@ant-design/icons';
import { Button, Popconfirm, Space, Tag } from 'antd';
import type { TableColumnsType } from 'antd';
import {
  renderAccountScope,
  renderAgentForAgentTable,
  renderAgentForBinding,
  renderBindingSummary,
  renderModel,
  renderPeer,
  renderWorkspace,
  type KnownAccountLabelResolver,
} from './renderers.js';
import type { RouteWorkspaceAgent, RouteWorkspaceBinding } from './types.js';

type AgentColumnOptions = {
  onEdit: (agent: RouteWorkspaceAgent) => void;
};

type BindingColumnOptions = {
  getKnownAccountLabel: KnownAccountLabelResolver;
  onDelete: (bindingId: string) => void;
  onEdit: (binding: RouteWorkspaceBinding) => void;
};

export function createAgentColumns({ onEdit }: AgentColumnOptions): TableColumnsType<RouteWorkspaceAgent> {
  return [
    { title: '代理 ID（Agent ID）', key: 'agentId', width: 220, render: (_v: unknown, record: RouteWorkspaceAgent) => renderAgentForAgentTable(record) },
    { title: '名称', dataIndex: 'name', key: 'name', width: 200, render: (value?: string) => value || '-' },
    { title: '工作空间', key: 'workspace', render: (_v: unknown, record: RouteWorkspaceAgent) => renderWorkspace(record) },
    { title: '模型', key: 'model', width: 260, render: (_v: unknown, record: RouteWorkspaceAgent) => renderModel(record) },
    {
      title: '操作',
      key: 'action',
      width: 120,
      render: (_v: unknown, record: RouteWorkspaceAgent) => (
        <Button type="text" icon={<EditOutlined />} onClick={() => onEdit(record)}>
          编辑
        </Button>
      ),
    },
  ];
}

export function createDefaultColumns({
  getKnownAccountLabel,
  onDelete,
  onEdit,
}: BindingColumnOptions): TableColumnsType<RouteWorkspaceBinding> {
  return [
    { title: '渠道', dataIndex: 'channelId', key: 'channelId', width: 120, render: (value: string) => <Tag color="blue">{value}</Tag> },
    {
      title: '账号入口',
      key: 'account',
      width: 220,
      render: (_v: unknown, record: RouteWorkspaceBinding) => renderAccountScope(record, getKnownAccountLabel),
    },
    { title: '默认代理（Agent）', key: 'agent', width: 240, render: (_v: unknown, record: RouteWorkspaceBinding) => renderAgentForBinding(record) },
    { title: '工作空间', key: 'workspace', width: 240, render: (_v: unknown, record: RouteWorkspaceBinding) => renderWorkspace(record) },
    {
      title: '说明',
      key: 'summary',
      render: (_v: unknown, record: RouteWorkspaceBinding) => renderBindingSummary(record, getKnownAccountLabel),
    },
    {
      title: '操作',
      key: 'action',
      width: 180,
      render: (_v: unknown, record: RouteWorkspaceBinding) => (
        <Space size="small">
          <Button type="text" icon={<EditOutlined />} onClick={() => onEdit(record)}>
            编辑
          </Button>
          <Popconfirm
            title="确认删除路由"
            description="删除后，该账号收到的消息将不再按当前默认规则路由。"
            onConfirm={() => onDelete(record.bindingId)}
            okText="删除"
            cancelText="取消"
            okButtonProps={{ danger: true }}
          >
            <Button type="text" danger>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];
}

export function createSpecialColumns({
  getKnownAccountLabel,
  onDelete,
  onEdit,
}: BindingColumnOptions): TableColumnsType<RouteWorkspaceBinding> {
  return [
    {
      title: '渠道',
      dataIndex: 'channelId',
      key: 'channelId',
      width: 120,
      render: (value: string) => <Tag color="blue">{value}</Tag>,
    },
    {
      title: '所属账号',
      key: 'account',
      width: 220,
      render: (_v: unknown, record: RouteWorkspaceBinding) => renderAccountScope(record, getKnownAccountLabel),
    },
    {
      title: '特殊对象',
      key: 'peer',
      width: 220,
      render: (_v: unknown, record: RouteWorkspaceBinding) => renderPeer(record.peer),
    },
    {
      title: '覆盖到代理（Agent）',
      key: 'agent',
      width: 240,
      render: (_v: unknown, record: RouteWorkspaceBinding) => renderAgentForBinding(record),
    },
    {
      title: '工作空间',
      key: 'workspace',
      width: 240,
      render: (_v: unknown, record: RouteWorkspaceBinding) => renderWorkspace(record),
    },
    {
      title: '说明',
      key: 'summary',
      render: (_v: unknown, record: RouteWorkspaceBinding) => renderBindingSummary(record, getKnownAccountLabel),
    },
    {
      title: '操作',
      key: 'action',
      width: 180,
      render: (_v: unknown, record: RouteWorkspaceBinding) => (
        <Space size="small">
          <Button type="text" icon={<EditOutlined />} onClick={() => onEdit(record)}>
            编辑
          </Button>
          <Popconfirm
            title="确认删除特殊路由"
            description="删除后，这个对象会回到所属账号的默认路由。"
            onConfirm={() => onDelete(record.bindingId)}
            okText="删除"
            cancelText="取消"
            okButtonProps={{ danger: true }}
          >
            <Button type="text" danger>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];
}

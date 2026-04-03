import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { App, AutoComplete, Button, Drawer, Form, Input, Select, Space, Table, Typography } from 'antd';
import type { RouteWorkspaceBinding, RouteWorkspaceState } from '@openclaw-web-panel/admin-contract';
import { useMemo, useState } from 'react';
import { useAdminClient } from '../../app/AdminClientContext.js';

export function RouteBindingSection({
  state,
  onChanged,
}: {
  state: RouteWorkspaceState;
  onChanged: () => Promise<void>;
}) {
  const client = useAdminClient();
  const { message } = App.useApp();
  const [form] = Form.useForm();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<RouteWorkspaceBinding | null>(null);
  const selectedChannel = Form.useWatch('channelId', form) as string | undefined;

  const channelOptions = useMemo(
    () => state.channels.map((item) => ({ value: item, label: item })),
    [state.channels],
  );
  const accountOptions = useMemo(
    () => (selectedChannel ? (state.accountsByChannel[selectedChannel] || []).map((item) => ({
      value: item.accountId,
      label: item.label,
    })) : []),
    [selectedChannel, state.accountsByChannel],
  );

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue({
      accountMode: 'default',
      channelId: state.channels[0] || 'feishu',
      agentId: state.defaultAgentId,
    });
    setDrawerOpen(true);
  };

  const openEdit = (binding: RouteWorkspaceBinding) => {
    setEditing(binding);
    form.setFieldsValue({
      bindingId: binding.bindingId,
      channelId: binding.channelId,
      accountMode: binding.accountMode,
      accountId: binding.accountId === '*' ? '' : binding.accountId,
      agentId: binding.agentId,
      peerKind: binding.peer?.kind,
      peerId: binding.peer?.id,
    });
    setDrawerOpen(true);
  };

  return (
    <>
      <Table
        rowKey="bindingId"
        dataSource={state.bindings}
        pagination={false}
        title={() => (
          <Space style={{ width: '100%', justifyContent: 'space-between' }}>
            <Typography.Text strong>2. 路由规则</Typography.Text>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
              新增规则
            </Button>
          </Space>
        )}
        columns={[
          {
            title: '匹配条件',
            key: 'match',
            render: (_value, record: RouteWorkspaceBinding) => (
              <Space direction="vertical" size={2}>
                <Typography.Text strong>{record.channelId}</Typography.Text>
                <Typography.Text type="secondary">
                  账号: {record.accountMode === 'any' ? '任意账号' : record.accountId}
                </Typography.Text>
                <Typography.Text type="secondary">
                  对象: {record.peer ? `${record.peer.kind}:${record.peer.id}` : '未限定'}
                </Typography.Text>
              </Space>
            ),
          },
          {
            title: '目标代理（Agent）',
            key: 'agent',
            render: (_value, record: RouteWorkspaceBinding) => (
              <Space direction="vertical" size={2}>
                <Typography.Text>{record.agentName || record.agentId}</Typography.Text>
                <Typography.Text type="secondary">
                  {record.effectiveWorkspace || '未配置工作空间'}
                </Typography.Text>
              </Space>
            ),
          },
          {
            title: '操作',
            key: 'actions',
            render: (_value, record: RouteWorkspaceBinding) => (
              <Space wrap>
                <Button icon={<EditOutlined />} onClick={() => openEdit(record)}>
                  编辑
                </Button>
                <Button
                  danger
                  icon={<DeleteOutlined />}
                  onClick={async () => {
                    try {
                      await client.deleteRouteWorkspaceBinding(record.bindingId);
                      await onChanged();
                      message.success('路由规则已删除');
                    } catch (error) {
                      message.error(error instanceof Error ? error.message : '删除失败');
                    }
                  }}
                >
                  删除
                </Button>
              </Space>
            ),
          },
        ]}
      />

      <Drawer
        title={editing ? '编辑路由规则' : '新增路由规则'}
        width={520}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        extra={(
          <Button
            type="primary"
            onClick={async () => {
              try {
                const values = await form.validateFields();
                await client.saveRouteWorkspaceBinding(values);
                await onChanged();
                setDrawerOpen(false);
                message.success('路由规则已保存');
              } catch (error) {
                if (error instanceof Error) {
                  message.error(error.message);
                }
              }
            }}
          >
            保存
          </Button>
        )}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="bindingId" hidden>
            <Input />
          </Form.Item>
          <Form.Item name="channelId" label="渠道" rules={[{ required: true, message: '请选择或输入渠道' }]}>
            <AutoComplete options={channelOptions} placeholder="优先从已配置渠道中选择" />
          </Form.Item>
          <Form.Item name="accountMode" label="账号范围">
            <Select
              options={[
                { label: '默认账号', value: 'default' },
                { label: '指定命名账号', value: 'named' },
                { label: '任意账号', value: 'any' },
              ]}
            />
          </Form.Item>
          <Form.Item shouldUpdate noStyle>
            {() => form.getFieldValue('accountMode') === 'named' ? (
              <Form.Item name="accountId" label="账号 ID" rules={[{ required: true, message: '请选择或输入账号 ID' }]}>
                <AutoComplete options={accountOptions} placeholder="优先从已配置账号中选择" />
              </Form.Item>
            ) : null}
          </Form.Item>
          <Form.Item name="agentId" label="目标代理（Agent）" rules={[{ required: true, message: '请选择目标代理（Agent）' }]}>
            <Select
              options={state.agents.map((item) => ({
                value: item.agentId,
                label: `${item.name || item.agentId}${item.effectiveWorkspace ? ` · ${item.effectiveWorkspace}` : ''}`,
              }))}
            />
          </Form.Item>
          <Form.Item name="peerKind" label="对象类型">
            <Select
              allowClear
              options={[
                { label: '私聊', value: 'direct' },
                { label: '群聊', value: 'group' },
                { label: '频道', value: 'channel' },
              ]}
            />
          </Form.Item>
          <Form.Item name="peerId" label="对象 ID">
            <Input placeholder="例如: ou_owner_user 或群 ID" />
          </Form.Item>
        </Form>
      </Drawer>
    </>
  );
}

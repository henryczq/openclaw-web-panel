import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { App, Button, Drawer, Form, Input, Space, Table, Tag, Typography } from 'antd';
import type { RouteWorkspaceAgent, RouteWorkspaceState } from '@openclaw-web-panel/admin-contract';
import { useState } from 'react';
import { useAdminClient } from '../../app/AdminClientContext.js';

export function AgentWorkspaceSection({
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
  const [editing, setEditing] = useState<RouteWorkspaceAgent | null>(null);

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    setDrawerOpen(true);
  };

  const openEdit = (agent: RouteWorkspaceAgent) => {
    setEditing(agent);
    form.setFieldsValue({
      agentId: agent.agentId,
      name: agent.name,
      workspace: agent.workspace || agent.effectiveWorkspace,
    });
    setDrawerOpen(true);
  };

  return (
    <>
      <Table
        rowKey="agentId"
        dataSource={state.agents}
        pagination={false}
        title={() => (
          <Space style={{ width: '100%', justifyContent: 'space-between' }}>
            <Typography.Text strong>1. 代理工作空间（Agent）</Typography.Text>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
              新增代理
            </Button>
          </Space>
        )}
        columns={[
          {
            title: '代理',
            key: 'agent',
            render: (_value, record: RouteWorkspaceAgent) => (
              <Space direction="vertical" size={2}>
                <Space>
                  <Typography.Text strong>{record.name || record.agentId}</Typography.Text>
                  <Tag>{record.agentId}</Tag>
                  {record.isDefault ? <Tag color="green">默认</Tag> : null}
                </Space>
                <Typography.Text type="secondary">
                  {record.effectiveWorkspace || '未配置工作空间'}
                </Typography.Text>
              </Space>
            ),
          },
          {
            title: '来源',
            dataIndex: 'workspaceSource',
            key: 'workspaceSource',
          },
          {
            title: '操作',
            key: 'actions',
            render: (_value, record: RouteWorkspaceAgent) => (
              <Space wrap>
                <Button icon={<EditOutlined />} onClick={() => openEdit(record)}>
                  编辑
                </Button>
                <Button
                  danger
                  icon={<DeleteOutlined />}
                  disabled={record.isDefault}
                  onClick={async () => {
                    try {
                      await client.deleteRouteWorkspaceAgent(record.agentId);
                      await onChanged();
                      message.success('代理已删除');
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
        title={editing ? `编辑代理 ${editing.agentId}` : '新增代理'}
        width={480}
        open={drawerOpen}
        onClose={() => setDrawerOpen(false)}
        extra={(
          <Button
            type="primary"
            onClick={async () => {
              try {
                const values = await form.validateFields();
                await client.saveRouteWorkspaceAgent(values);
                await onChanged();
                setDrawerOpen(false);
                message.success('代理已保存');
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
          <Form.Item name="agentId" label="代理 ID（Agent ID）" rules={[{ required: true, message: '请输入代理 ID（Agent ID）' }]}>
            <Input disabled={Boolean(editing)} placeholder="例如: support" />
          </Form.Item>
          <Form.Item name="name" label="代理名称">
            <Input placeholder="例如: 小红书发布" />
          </Form.Item>
          <Form.Item name="workspace" label="工作空间路径">
            <Input placeholder="例如: ~/.openclaw/ws-xhs" />
          </Form.Item>
        </Form>
      </Drawer>
    </>
  );
}

import { DeleteOutlined, EditOutlined, PlusOutlined, QrcodeOutlined } from '@ant-design/icons';
import { App, Button, Drawer, Form, Space, Table, Tag, Typography } from 'antd';
import type { FeishuAccount, FeishuSettingsState } from '@openclaw-web-panel/admin-contract';
import { useState } from 'react';
import { useAdminClient } from '../../app/AdminClientContext.js';
import { FeishuAccountEditorDrawer } from './FeishuAccountEditorDrawer.js';
import { FeishuBotOnboardModal } from './FeishuBotOnboardModal.js';
import { FeishuGroupOverridesManager } from './FeishuGroupOverridesManager.js';
import {
  buildFeishuChannelPayload,
  toFeishuAccountEditorFormValues,
  type FeishuAccountEditorFormValues,
} from './feishuFormUtils.js';

function renderAccountDisplayHint(record: FeishuAccount) {
  const displayName = record.name || record.botName;
  if (!displayName) {
    return null;
  }

  if (record.name && record.botName && record.name !== record.botName) {
    return (
      <Typography.Text type="secondary">
        兼容值：name = {record.name} | botName = {record.botName}
      </Typography.Text>
    );
  }

  return <Typography.Text type="secondary">显示名称：{displayName}</Typography.Text>;
}

export function FeishuAccountsTable({
  settings,
  onChanged,
}: {
  settings: FeishuSettingsState;
  onChanged: () => Promise<void>;
}) {
  const client = useAdminClient();
  const { message } = App.useApp();
  const [form] = Form.useForm<FeishuAccountEditorFormValues>();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<FeishuAccount | null>(null);
  const [groupDrawerOpen, setGroupDrawerOpen] = useState(false);
  const [groupEditingAccount, setGroupEditingAccount] = useState<FeishuAccount | null>(null);
  const [onboardOpen, setOnboardOpen] = useState(false);

  const openCreate = () => {
    setEditing(null);
    form.resetFields();
    form.setFieldsValue(toFeishuAccountEditorFormValues(null));
    setDrawerOpen(true);
  };

  const openEdit = (account: FeishuAccount) => {
    setEditing(account);
    form.resetFields();
    form.setFieldsValue(toFeishuAccountEditorFormValues(account));
    setDrawerOpen(true);
  };

  const openGroupEditor = (account: FeishuAccount) => {
    setGroupEditingAccount(account);
    setGroupDrawerOpen(true);
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      await client.saveFeishuAccount(values.accountId, buildFeishuChannelPayload(values));
      await onChanged();
      setDrawerOpen(false);
      message.success('飞书账号已保存');
    } catch (error) {
      if (error instanceof Error) {
        message.error(error.message);
      }
    }
  };

  return (
    <>
      <Table
        rowKey="accountId"
        dataSource={settings.accounts}
        pagination={false}
        columns={[
          {
            title: '账号',
            key: 'account',
            render: (_value: unknown, record: FeishuAccount) => (
              <Space direction="vertical" size={2}>
                <Space>
                  <Typography.Text strong>{record.name || record.botName || record.accountId}</Typography.Text>
                  <Tag>{record.accountId}</Tag>
                  {record.enabled ? <Tag color="green">启用</Tag> : <Tag>停用</Tag>}
                </Space>
                <Typography.Text type="secondary">
                  {record.configured ? '已配置 App ID / Secret' : '尚未完整配置凭据'}
                </Typography.Text>
                {renderAccountDisplayHint(record)}
              </Space>
            ),
          },
          {
            title: '策略',
            key: 'policy',
            render: (_value: unknown, record: FeishuAccount) => `${record.dmPolicy || '-'} / ${record.groupPolicy || '-'}`,
          },
          {
            title: '操作',
            key: 'actions',
            render: (_value: unknown, record: FeishuAccount) => (
              <Space wrap>
                <Button icon={<EditOutlined />} onClick={() => openEdit(record)}>
                  编辑
                </Button>
                <Button onClick={() => openGroupEditor(record)}>群组规则</Button>
                <Button
                  onClick={async () => {
                    try {
                      await client.setFeishuAccountEnabled(record.accountId, !record.enabled);
                      await onChanged();
                      message.success('账号状态已更新');
                    } catch (error) {
                      message.error(error instanceof Error ? error.message : '更新失败');
                    }
                  }}
                >
                  {record.enabled ? '停用' : '启用'}
                </Button>
                <Button
                  danger
                  icon={<DeleteOutlined />}
                  onClick={async () => {
                    try {
                      await client.deleteFeishuAccount(record.accountId);
                      await onChanged();
                      message.success('账号已删除');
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
        title={() => (
          <Space style={{ width: '100%', justifyContent: 'space-between' }}>
            <Typography.Text strong>命名账号</Typography.Text>
            <Space>
              <Button icon={<QrcodeOutlined />} onClick={() => setOnboardOpen(true)}>
                二维码添加账号
              </Button>
              <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
                新增账号
              </Button>
            </Space>
          </Space>
        )}
      />

      <FeishuAccountEditorDrawer
        form={form}
        editing={editing}
        open={drawerOpen}
        policyOptions={settings.policyOptions}
        onClose={() => setDrawerOpen(false)}
        onSave={() => void handleSave()}
      />

      <Drawer
        title={groupEditingAccount ? `群组规则 - ${groupEditingAccount.accountId}` : '群组规则'}
        width={880}
        open={groupDrawerOpen}
        onClose={() => setGroupDrawerOpen(false)}
        destroyOnClose
      >
        {groupEditingAccount ? (
          <FeishuGroupOverridesManager
            account={settings.accounts.find((item) => item.accountId === groupEditingAccount.accountId) || groupEditingAccount}
            policyOptions={settings.policyOptions}
            onChanged={async () => {
              await onChanged();
            }}
          />
        ) : null}
      </Drawer>

      <FeishuBotOnboardModal
        open={onboardOpen}
        existingAccountIds={settings.accounts.map((item) => item.accountId)}
        hasDefaultAccount={Boolean(settings.defaultAccount?.configured)}
        bootstrapPlugin={false}
        onClose={() => setOnboardOpen(false)}
        onApplied={async () => {
          await onChanged();
        }}
      />
    </>
  );
}

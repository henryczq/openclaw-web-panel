import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import type { FeishuAccount, FeishuGroupRecord, PolicyOptionGroup } from '@openclaw-web-panel/admin-contract';
import { Alert, App, Button, Card, Empty, Form, Popconfirm, Space, Table, Typography } from 'antd';
import { useMemo, useState } from 'react';
import { useAdminClient } from '../../app/AdminClientContext.js';
import { FeishuGroupRuleDrawer } from './FeishuGroupRuleDrawer.js';
import {
  buildFeishuGroupPayload,
  buildFeishuGroupSummaryTags,
  toFeishuGroupFormValues,
  type FeishuGroupRuleFormValues,
} from './feishuGroupOverrideUtils.js';

export function FeishuGroupOverridesManager({
  account,
  policyOptions,
  onChanged,
  title = '群组默认与覆盖配置',
}: {
  account: FeishuAccount | null | undefined;
  policyOptions: PolicyOptionGroup;
  onChanged: () => Promise<void>;
  title?: string;
}) {
  const client = useAdminClient();
  const { message } = App.useApp();
  const [form] = Form.useForm<FeishuGroupRuleFormValues>();
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [editing, setEditing] = useState<FeishuGroupRecord | null>(null);
  const [editingDefault, setEditingDefault] = useState(false);

  const groupOverrides = useMemo(() => account?.groupOverrides || [], [account?.groupOverrides]);
  const defaultGroup = groupOverrides.find((item) => item.groupId === '*') || null;
  const specificGroups = groupOverrides.filter((item) => item.groupId !== '*');

  const openDefaultEditor = () => {
    setEditing(defaultGroup);
    setEditingDefault(true);
    form.resetFields();
    form.setFieldsValue(toFeishuGroupFormValues(defaultGroup, '*'));
    setDrawerOpen(true);
  };

  const openCreateGroup = () => {
    setEditing(null);
    setEditingDefault(false);
    form.resetFields();
    form.setFieldsValue(toFeishuGroupFormValues(null));
    setDrawerOpen(true);
  };

  const openEditGroup = (record: FeishuGroupRecord) => {
    setEditing(record);
    setEditingDefault(false);
    form.resetFields();
    form.setFieldsValue(toFeishuGroupFormValues(record));
    setDrawerOpen(true);
  };

  const handleSave = async () => {
    if (!account) {
      return;
    }

    try {
      const values = await form.validateFields();
      const groupId = editingDefault ? '*' : String(values.groupId || '').trim();

      await client.saveFeishuGroup(account.accountId, groupId, buildFeishuGroupPayload(values));

      await onChanged();
      setDrawerOpen(false);
      message.success('群组规则已保存');
    } catch (error) {
      if (error instanceof Error) {
        message.error(error.message);
      }
    }
  };

  if (!account) {
    return null;
  }

  return (
    <Card
      title={title}
      extra={(
        <Space>
          <Button onClick={openDefaultEditor}>
            {defaultGroup ? '编辑群组默认配置 (*)' : '新增群组默认配置 (*)'}
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreateGroup}>
            新增指定群规则
          </Button>
        </Space>
      )}
    >
      <Space direction="vertical" size={16} style={{ width: '100%' }}>
        <Typography.Text type="secondary">
          `groups["*"]` 会作为群组公共参数，优先级低于具体群规则，高于账号外层的 `requireMention / groupPolicy`。
        </Typography.Text>

        {account.inheritsDefaultGroups ? (
          <Alert
            type="info"
            showIcon
            message={`当前账号 ${account.accountId} 没有自己的 groups 配置，运行时会继续沿用默认账号的群组规则。`}
          />
        ) : null}

        <div>
          <Typography.Title level={5} style={{ marginBottom: 8 }}>
            群组默认配置 (*)
          </Typography.Title>
          {defaultGroup ? (
            <Space direction="vertical" size={8} style={{ width: '100%' }}>
              <Space wrap>{buildFeishuGroupSummaryTags(defaultGroup)}</Space>
              <Space>
                <Button icon={<EditOutlined />} onClick={openDefaultEditor}>
                  编辑默认配置
                </Button>
                <Popconfirm
                  title="删除群组默认配置"
                  description="删除后，群组公共参数会回退到账号外层配置。"
                  onConfirm={async () => {
                    try {
                      await client.deleteFeishuGroup(account.accountId, '*');
                      await onChanged();
                      message.success('群组默认配置已删除');
                    } catch (error) {
                      message.error(error instanceof Error ? error.message : '删除失败');
                    }
                  }}
                >
                  <Button danger icon={<DeleteOutlined />}>
                    删除默认配置
                  </Button>
                </Popconfirm>
              </Space>
            </Space>
          ) : (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description={'还没有配置 groups["*"]，当前会直接使用账号外层的群聊设置。'}
            />
          )}
        </div>

        <div>
          <Typography.Title level={5} style={{ marginBottom: 8 }}>
            指定群覆盖规则
          </Typography.Title>
          <Table
            rowKey="groupId"
            dataSource={specificGroups}
            pagination={false}
            locale={{ emptyText: '还没有指定群覆盖规则' }}
            columns={[
              {
                title: '群组',
                dataIndex: 'groupId',
                key: 'groupId',
                render: (value: string) => (
                  <Space direction="vertical" size={2}>
                    <Typography.Text strong>{value}</Typography.Text>
                    <Typography.Text type="secondary">具体群规则优先级最高</Typography.Text>
                  </Space>
                ),
              },
              {
                title: '规则摘要',
                key: 'summary',
                render: (_value: unknown, record: FeishuGroupRecord) => <Space wrap>{buildFeishuGroupSummaryTags(record)}</Space>,
              },
              {
                title: '操作',
                key: 'actions',
                render: (_value: unknown, record: FeishuGroupRecord) => (
                  <Space wrap>
                    <Button icon={<EditOutlined />} onClick={() => openEditGroup(record)}>
                      编辑
                    </Button>
                    <Popconfirm
                      title={`删除群组规则 ${record.groupId}`}
                      onConfirm={async () => {
                        try {
                          await client.deleteFeishuGroup(account.accountId, record.groupId);
                          await onChanged();
                          message.success('群组规则已删除');
                        } catch (error) {
                          message.error(error instanceof Error ? error.message : '删除失败');
                        }
                      }}
                    >
                      <Button danger icon={<DeleteOutlined />}>
                        删除
                      </Button>
                    </Popconfirm>
                  </Space>
                ),
              },
            ]}
          />
        </div>
      </Space>

      <FeishuGroupRuleDrawer
        form={form}
        editing={editing}
        editingDefault={editingDefault}
        open={drawerOpen}
        policyOptions={policyOptions}
        onClose={() => setDrawerOpen(false)}
        onSave={() => void handleSave()}
      />
    </Card>
  );
}

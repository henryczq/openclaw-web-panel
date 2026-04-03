import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined, SaveOutlined } from '@ant-design/icons';
import {
  Alert,
  App,
  Button,
  Card,
  Form,
  Input,
  Modal,
  Popconfirm,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  Typography,
} from 'antd';
import { useEffect, useMemo, useState } from 'react';
import type { ConfigSectionSnapshot } from '@openclaw-web-panel/admin-contract';
import { useAdminClient } from '../../app/AdminClientContext.js';
import { useAsyncData } from '../../hooks/useAsyncData.js';
import {
  ChannelPluginBlockOverlay,
  isChannelPluginReady,
  resolveChannelEnabledValue,
  type ChannelPluginGuardProps,
} from './shared/channelPluginGuard.js';

type MutableRecord = Record<string, unknown>;

type TelegramFormValues = {
  enabled: boolean;
  defaultAccount?: string;
  botToken?: string;
  dmPolicy: string;
  groupPolicy: string;
  streaming: string;
  proxy?: string;
  allowFrom?: string[];
  groupAllowFrom?: string[];
  requireMention: boolean;
};

type TelegramAccountRecord = {
  accountId: string;
  raw: MutableRecord;
};

const TELEGRAM_DM_POLICY_OPTIONS = [
  { value: 'pairing', label: 'pairing', description: '只有已完成配对的用户才能在私聊触发机器人。' },
  { value: 'allowlist', label: 'allowlist', description: '只有允许名单中的用户才能在私聊触发机器人。' },
  { value: 'open', label: 'open', description: '任何用户都可以直接在私聊中触发机器人。' },
  { value: 'disabled', label: 'disabled', description: '完全关闭私聊消息处理。' },
];

const TELEGRAM_GROUP_POLICY_OPTIONS = [
  { value: 'allowlist', label: 'allowlist', description: '只有允许名单中的群或发送者可以触发机器人。' },
  { value: 'open', label: 'open', description: '所有群聊都可以触发机器人。' },
  { value: 'disabled', label: 'disabled', description: '完全关闭群聊消息处理。' },
];

const TELEGRAM_STREAMING_OPTIONS = [
  { value: 'off', label: 'off', description: '关闭流式预览，只发送最终消息。' },
  { value: 'partial', label: 'partial', description: '使用单条预览消息持续更新，最终再收敛。' },
  { value: 'block', label: 'block', description: '兼容旧模式的块状流式输出。' },
  { value: 'progress', label: 'progress', description: '兼容旧配置，运行时会映射为 partial。' },
];

const TEXT = {
  title: 'Telegram',
  introTitle: 'Telegram 渠道配置',
  introDesc:
    '这里直接编辑 channels.telegram 片段，适合维护默认 Bot、代理、私聊/群聊策略、多账号 Bot 以及默认 requireMention 行为。',
} as const;

function isRecord(value: unknown): value is MutableRecord {
  return Boolean(value) && typeof value === 'object' && !Array.isArray(value);
}

function cloneRecord(value: unknown): MutableRecord {
  return isRecord(value) ? { ...value } : {};
}

function trimToUndefined(value?: string) {
  const trimmed = typeof value === 'string' ? value.trim() : '';
  return trimmed || undefined;
}

function normalizeTags(values?: string[]) {
  if (!Array.isArray(values)) {
    return [];
  }

  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values) {
    const trimmed = typeof value === 'string' ? value.trim() : '';
    if (!trimmed || seen.has(trimmed)) {
      continue;
    }
    seen.add(trimmed);
    result.push(trimmed);
  }
  return result;
}

function toJson(value: unknown) {
  return `${JSON.stringify(value, null, 2)}\n`;
}

function getChannelsSection(sections?: ConfigSectionSnapshot[] | null) {
  return (sections || []).find((section) => section.id === 'channels') || null;
}

function getTelegramConfig(section: ConfigSectionSnapshot | null) {
  const channels = isRecord(section?.parsed) ? section?.parsed : {};
  return cloneRecord(isRecord(channels.telegram) ? channels.telegram : {});
}

function getWildcardGroup(config: MutableRecord) {
  const groups = cloneRecord(config.groups);
  return cloneRecord(groups['*']);
}

function getRequireMention(config: MutableRecord) {
  return getWildcardGroup(config).requireMention === true;
}

function setRequireMention(config: MutableRecord, enabled: boolean) {
  const groups = cloneRecord(config.groups);
  const wildcard = cloneRecord(groups['*']);

  if (enabled) {
    wildcard.requireMention = true;
  } else {
    delete wildcard.requireMention;
  }

  if (Object.keys(wildcard).length > 0) {
    groups['*'] = wildcard;
  } else {
    delete groups['*'];
  }

  if (Object.keys(groups).length > 0) {
    config.groups = groups;
  } else {
    delete config.groups;
  }
}

function getAccounts(config: MutableRecord): TelegramAccountRecord[] {
  const accounts = cloneRecord(config.accounts);
  return Object.entries(accounts)
    .filter(([, value]) => isRecord(value))
    .map(([accountId, value]) => ({
      accountId,
      raw: cloneRecord(value),
    }))
    .sort((left, right) => left.accountId.localeCompare(right.accountId));
}

function maskToken(token?: string) {
  const trimmed = trimToUndefined(token);
  if (!trimmed) {
    return '-';
  }
  if (trimmed.length <= 10) {
    return trimmed;
  }
  return `${trimmed.slice(0, 6)}...${trimmed.slice(-4)}`;
}

function getFormValues(config: MutableRecord, pluginInstalled?: boolean, pluginEnabled?: boolean): TelegramFormValues {
  return {
    enabled: resolveChannelEnabledValue(
      typeof config.enabled === 'boolean' ? config.enabled : undefined,
      pluginInstalled,
      pluginEnabled,
    ),
    defaultAccount: trimToUndefined(String(config.defaultAccount || '')),
    botToken: trimToUndefined(String(config.botToken || '')),
    dmPolicy: String(config.dmPolicy || 'pairing'),
    groupPolicy: String(config.groupPolicy || 'allowlist'),
    streaming: String(config.streaming || 'partial'),
    proxy: trimToUndefined(String(config.proxy || '')),
    allowFrom: Array.isArray(config.allowFrom) ? normalizeTags(config.allowFrom as string[]) : [],
    groupAllowFrom: Array.isArray(config.groupAllowFrom) ? normalizeTags(config.groupAllowFrom as string[]) : [],
    requireMention: getRequireMention(config),
  };
}

function assignField(target: MutableRecord, key: string, value: unknown) {
  if (value === undefined) {
    delete target[key];
    return;
  }
  target[key] = value;
}

function applyFormValues(target: MutableRecord, values: TelegramFormValues) {
  target.enabled = values.enabled === true;
  assignField(target, 'defaultAccount', trimToUndefined(values.defaultAccount));
  assignField(target, 'botToken', trimToUndefined(values.botToken));
  assignField(target, 'dmPolicy', trimToUndefined(values.dmPolicy));
  assignField(target, 'groupPolicy', trimToUndefined(values.groupPolicy));
  assignField(target, 'streaming', trimToUndefined(values.streaming));
  assignField(target, 'proxy', trimToUndefined(values.proxy));

  const allowFrom = normalizeTags(values.allowFrom);
  const groupAllowFrom = normalizeTags(values.groupAllowFrom);
  assignField(target, 'allowFrom', allowFrom.length > 0 ? allowFrom : undefined);
  assignField(target, 'groupAllowFrom', groupAllowFrom.length > 0 ? groupAllowFrom : undefined);
  setRequireMention(target, values.requireMention === true);
}

export function TelegramSettingsPage({
  onChanged,
  pluginInstalled,
  pluginEnabled,
  pluginName,
  adminUrl,
  onOpenChannelPlugins,
}: {
  onChanged?: () => void;
} & ChannelPluginGuardProps) {
  const client = useAdminClient();
  const { message } = App.useApp();
  const query = useAsyncData(() => client.getConfigSections());
  const [defaultForm] = Form.useForm<TelegramFormValues>();
  const [accountForm] = Form.useForm<TelegramFormValues & { accountId: string }>();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAccountId, setEditingAccountId] = useState<string | null>(null);
  const pluginReady = isChannelPluginReady({ pluginInstalled, pluginEnabled });

  const channelsSection = useMemo(() => getChannelsSection(query.data), [query.data]);
  const telegramConfig = useMemo(() => getTelegramConfig(channelsSection), [channelsSection]);
  const accounts = useMemo(() => getAccounts(telegramConfig), [telegramConfig]);

  useEffect(() => {
    defaultForm.setFieldsValue(getFormValues(telegramConfig, pluginInstalled, pluginEnabled));
  }, [defaultForm, pluginEnabled, pluginInstalled, telegramConfig]);

  const saveChannels = async (mutate: (channels: MutableRecord) => void) => {
    const currentSection = getChannelsSection(query.data);
    const nextChannels = isRecord(currentSection?.parsed) ? { ...(currentSection?.parsed as MutableRecord) } : {};
    mutate(nextChannels);
    await client.saveConfigSection('channels', toJson(nextChannels));
    await query.reload();
    onChanged?.();
  };

  const handleSaveDefault = async () => {
    try {
      const values = await defaultForm.validateFields();
      await saveChannels((channels) => {
        const nextTelegram = cloneRecord(isRecord(channels.telegram) ? channels.telegram : {});
        applyFormValues(nextTelegram, values);
        channels.telegram = nextTelegram;
      });
      message.success('Telegram 默认配置已保存');
    } catch (error) {
      if (error instanceof Error) {
        message.error(error.message);
      }
    }
  };

  const handleDeleteChannel = async () => {
    try {
      await saveChannels((channels) => {
        delete channels.telegram;
      });
      message.success('Telegram 渠道配置已删除');
    } catch (error) {
      message.error(error instanceof Error ? error.message : '删除 Telegram 配置失败');
    }
  };

  const openCreateAccount = () => {
    setEditingAccountId(null);
    accountForm.resetFields();
    accountForm.setFieldsValue({
      accountId: '',
      ...getFormValues({}, pluginInstalled, pluginEnabled),
      enabled: true,
      dmPolicy: 'pairing',
      groupPolicy: 'allowlist',
      streaming: 'partial',
    });
    setModalOpen(true);
  };

  const openEditAccount = (account: TelegramAccountRecord) => {
    setEditingAccountId(account.accountId);
    accountForm.resetFields();
    accountForm.setFieldsValue({
      accountId: account.accountId,
      ...getFormValues(account.raw, pluginInstalled, pluginEnabled),
    });
    setModalOpen(true);
  };

  const closeModal = () => {
    setEditingAccountId(null);
    setModalOpen(false);
    accountForm.resetFields();
  };

  const handleSaveAccount = async () => {
    try {
      const values = await accountForm.validateFields();
      const accountId = trimToUndefined(values.accountId);
      if (!accountId) {
        throw new Error('账号 ID 不能为空');
      }

      await saveChannels((channels) => {
        const nextTelegram = cloneRecord(isRecord(channels.telegram) ? channels.telegram : {});
        const nextAccounts = cloneRecord(nextTelegram.accounts);
        const currentAccount = cloneRecord(nextAccounts[editingAccountId || accountId]);
        const nextAccount = cloneRecord(currentAccount);
        applyFormValues(nextAccount, values);

        if (editingAccountId && editingAccountId !== accountId) {
          delete nextAccounts[editingAccountId];
        }
        nextAccounts[accountId] = nextAccount;
        nextTelegram.accounts = nextAccounts;
        channels.telegram = nextTelegram;
      });

      closeModal();
      message.success(editingAccountId ? 'Telegram 账号已更新' : 'Telegram 账号已添加');
    } catch (error) {
      if (error instanceof Error) {
        message.error(error.message);
      }
    }
  };

  const handleDeleteAccount = async (accountId: string) => {
    try {
      await saveChannels((channels) => {
        const nextTelegram = cloneRecord(isRecord(channels.telegram) ? channels.telegram : {});
        const nextAccounts = cloneRecord(nextTelegram.accounts);
        delete nextAccounts[accountId];
        if (Object.keys(nextAccounts).length > 0) {
          nextTelegram.accounts = nextAccounts;
        } else {
          delete nextTelegram.accounts;
        }
        if (trimToUndefined(String(nextTelegram.defaultAccount || '')) === accountId) {
          delete nextTelegram.defaultAccount;
        }
        channels.telegram = nextTelegram;
      });
      message.success('Telegram 账号已删除');
    } catch (error) {
      message.error(error instanceof Error ? error.message : '删除 Telegram 账号失败');
    }
  };

  const handleToggleAccountEnabled = async (accountId: string, enabled: boolean) => {
    try {
      await saveChannels((channels) => {
        const nextTelegram = cloneRecord(isRecord(channels.telegram) ? channels.telegram : {});
        const nextAccounts = cloneRecord(nextTelegram.accounts);
        const nextAccount = cloneRecord(nextAccounts[accountId]);
        nextAccount.enabled = enabled;
        nextAccounts[accountId] = nextAccount;
        nextTelegram.accounts = nextAccounts;
        channels.telegram = nextTelegram;
      });
      message.success(`Telegram 账号已${enabled ? '启用' : '禁用'}`);
    } catch (error) {
      message.error(error instanceof Error ? error.message : '更新账号状态失败');
    }
  };

  const defaultAccountOptions = useMemo(
    () => accounts.map((account) => ({ value: account.accountId, label: account.accountId })),
    [accounts],
  );

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Alert type="info" showIcon message={TEXT.introTitle} description={TEXT.introDesc} />
      {query.error ? <Alert type="error" showIcon message={query.error} /> : null}

      <ChannelPluginBlockOverlay
        pluginInstalled={pluginInstalled}
        pluginEnabled={pluginEnabled}
        pluginName={pluginName}
        adminUrl={adminUrl}
        onOpenChannelPlugins={onOpenChannelPlugins}
        minHeight={520}
      >
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <Card
            title={`${TEXT.title} 默认配置`}
            extra={
              <Space>
                <Button icon={<ReloadOutlined />} onClick={() => void query.reload()} loading={query.loading}>
                  刷新
                </Button>
                <Popconfirm
                  title="确认删除 Telegram 配置"
                  description="删除后会移除整个 channels.telegram 片段。"
                  onConfirm={() => void handleDeleteChannel()}
                  okText="删除"
                  cancelText="取消"
                  okButtonProps={{ danger: true }}
                >
                  <Button danger icon={<DeleteOutlined />}>
                    删除配置
                  </Button>
                </Popconfirm>
                <Button type="primary" icon={<SaveOutlined />} onClick={() => void handleSaveDefault()} loading={query.loading}>
                  保存默认配置
                </Button>
              </Space>
            }
          >
            <Form form={defaultForm} layout="vertical">
              <Space direction="vertical" size={12} style={{ width: '100%' }}>
                <Form.Item name="enabled" label="启用 Telegram 渠道" valuePropName="checked">
                  <Switch checkedChildren="已启用" unCheckedChildren="未启用" />
                </Form.Item>

                <Form.Item name="defaultAccount" label="默认账号" extra="多账号时建议显式指定默认账号，避免运行时按首个账号回退。">
                  <Select allowClear showSearch placeholder="请选择默认账号" options={defaultAccountOptions} />
                </Form.Item>

                <Form.Item name="botToken" label="默认 Bot Token" extra="对应 channels.telegram.botToken。多账号模式下可以留空，由默认账号承担默认路由。">
                  <Input.Password placeholder="例如：123456789:AA..." />
                </Form.Item>

                <Space size={16} align="start" wrap style={{ width: '100%' }}>
                  <Form.Item name="dmPolicy" label="私聊策略" style={{ minWidth: 220, flex: 1 }}>
                    <Select options={TELEGRAM_DM_POLICY_OPTIONS} optionFilterProp="label" />
                  </Form.Item>
                  <Form.Item name="groupPolicy" label="群聊策略" style={{ minWidth: 220, flex: 1 }}>
                    <Select options={TELEGRAM_GROUP_POLICY_OPTIONS} optionFilterProp="label" />
                  </Form.Item>
                  <Form.Item name="streaming" label="流式预览" style={{ minWidth: 220, flex: 1 }}>
                    <Select options={TELEGRAM_STREAMING_OPTIONS} optionFilterProp="label" />
                  </Form.Item>
                </Space>

                <Form.Item name="proxy" label="代理地址" extra="例如：socks5://127.0.0.1:7897，用于 Telegram Bot API 请求。">
                  <Input allowClear placeholder="例如：socks5://127.0.0.1:7897" />
                </Form.Item>

                <Form.Item name="allowFrom" label="私聊允许名单" extra='对应 channels.telegram.allowFrom。可填写 Telegram 用户 ID 或 "*"' >
                  <Select mode="tags" allowClear tokenSeparators={[',', ' ']} placeholder='例如：* 或 123456789' />
                </Form.Item>

                <Form.Item name="groupAllowFrom" label="群聊发送者允许名单" extra="对应 channels.telegram.groupAllowFrom。">
                  <Select mode="tags" allowClear tokenSeparators={[',', ' ']} placeholder="例如：123456789" />
                </Form.Item>

                <Form.Item
                  name="requireMention"
                  label='默认要求 @ 机器人'
                  valuePropName="checked"
                  extra='界面会写入 channels.telegram.groups["*"].requireMention。'
                >
                  <Switch checkedChildren="需要" unCheckedChildren="不需要" />
                </Form.Item>
              </Space>
            </Form>
          </Card>

          <Card
            title="Telegram 多账号"
            extra={
              <Space>
                <Button icon={<ReloadOutlined />} onClick={() => void query.reload()} loading={query.loading}>
                  刷新
                </Button>
                <Button type="primary" icon={<PlusOutlined />} onClick={openCreateAccount}>
                  新增账号
                </Button>
              </Space>
            }
          >
            <Table<TelegramAccountRecord>
              rowKey="accountId"
              loading={query.loading}
              pagination={false}
              dataSource={accounts}
              locale={{ emptyText: '当前还没有配置 Telegram 多账号' }}
              columns={[
                {
                  title: '账号 ID',
                  key: 'accountId',
                  width: 180,
                  render: (_value, record) => (
                    <Space>
                      <Typography.Text strong>{record.accountId}</Typography.Text>
                      {trimToUndefined(String(telegramConfig.defaultAccount || '')) === record.accountId ? <Tag color="gold">默认</Tag> : null}
                    </Space>
                  ),
                },
                {
                  title: '状态',
                  key: 'enabled',
                  width: 120,
                  render: (_value, record) => (
                    <Switch
                      size="small"
                      checked={record.raw.enabled !== false}
                      onChange={(checked) => {
                        void handleToggleAccountEnabled(record.accountId, checked);
                      }}
                    />
                  ),
                },
                {
                  title: 'Bot Token',
                  key: 'botToken',
                  width: 180,
                  render: (_value, record) => maskToken(String(record.raw.botToken || '')),
                },
                {
                  title: '策略',
                  key: 'policy',
                  width: 240,
                  render: (_value, record) => (
                    <Space direction="vertical" size={0}>
                      <Typography.Text type="secondary">私聊: {String(record.raw.dmPolicy || 'pairing')}</Typography.Text>
                      <Typography.Text type="secondary">群聊: {String(record.raw.groupPolicy || 'allowlist')}</Typography.Text>
                    </Space>
                  ),
                },
                {
                  title: '流式 / 提及',
                  key: 'streaming',
                  width: 180,
                  render: (_value, record) => (
                    <Space direction="vertical" size={0}>
                      <Typography.Text type="secondary">{String(record.raw.streaming || 'partial')}</Typography.Text>
                      <Typography.Text type="secondary">
                        {getRequireMention(record.raw) ? '默认需要 @' : '默认不要求 @'}
                      </Typography.Text>
                    </Space>
                  ),
                },
                {
                  title: '操作',
                  key: 'actions',
                  width: 160,
                  render: (_value, record) => (
                    <Space>
                      <Button type="text" icon={<EditOutlined />} onClick={() => openEditAccount(record)}>
                        编辑
                      </Button>
                      <Popconfirm
                        title="确认删除账号"
                        description={`删除后将移除 Telegram 账号 ${record.accountId}。`}
                        onConfirm={() => void handleDeleteAccount(record.accountId)}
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
              ]}
            />
          </Card>
        </Space>
      </ChannelPluginBlockOverlay>

      {pluginReady ? (
        <Modal
          title={editingAccountId ? `编辑 Telegram 账号 - ${editingAccountId}` : '新增 Telegram 账号'}
          open={modalOpen}
          onCancel={closeModal}
          onOk={() => void handleSaveAccount()}
          destroyOnClose
          width={720}
        >
          <Form form={accountForm} layout="vertical" preserve={false}>
            <Form.Item
              name="accountId"
              label="账号 ID"
              rules={[
                { required: true, message: '请输入账号 ID' },
                { pattern: /^[a-zA-Z0-9_-]+$/, message: '只能包含字母、数字、下划线和中划线' },
              ]}
              extra="通常填写 Telegram Bot 对应的 botId，保存到 channels.telegram.accounts.<accountId>。"
            >
              <Input placeholder="例如：8443307697" disabled={Boolean(editingAccountId)} />
            </Form.Item>

            <Form.Item name="enabled" label="启用该账号" valuePropName="checked">
              <Switch checkedChildren="已启用" unCheckedChildren="未启用" />
            </Form.Item>

            <Form.Item name="botToken" label="Bot Token" extra="对应 channels.telegram.accounts.<accountId>.botToken。">
              <Input.Password placeholder="例如：8443307697:AA..." />
            </Form.Item>

            <Space size={16} align="start" wrap style={{ width: '100%' }}>
              <Form.Item name="dmPolicy" label="私聊策略" style={{ minWidth: 220, flex: 1 }}>
                <Select options={TELEGRAM_DM_POLICY_OPTIONS} optionFilterProp="label" />
              </Form.Item>
              <Form.Item name="groupPolicy" label="群聊策略" style={{ minWidth: 220, flex: 1 }}>
                <Select options={TELEGRAM_GROUP_POLICY_OPTIONS} optionFilterProp="label" />
              </Form.Item>
              <Form.Item name="streaming" label="流式预览" style={{ minWidth: 220, flex: 1 }}>
                <Select options={TELEGRAM_STREAMING_OPTIONS} optionFilterProp="label" />
              </Form.Item>
            </Space>

            <Form.Item name="proxy" label="代理地址" extra="账号级代理为空时会继承 channels.telegram.proxy。">
              <Input allowClear placeholder="例如：socks5://127.0.0.1:7897" />
            </Form.Item>

            <Form.Item name="allowFrom" label="私聊允许名单">
              <Select mode="tags" allowClear tokenSeparators={[',', ' ']} placeholder='例如：* 或 123456789' />
            </Form.Item>

            <Form.Item name="groupAllowFrom" label="群聊发送者允许名单">
              <Select mode="tags" allowClear tokenSeparators={[',', ' ']} placeholder="例如：123456789" />
            </Form.Item>

            <Form.Item
              name="requireMention"
              label='默认要求 @ 机器人'
              valuePropName="checked"
              extra='界面会写入 channels.telegram.accounts.<accountId>.groups["*"].requireMention。'
            >
              <Switch checkedChildren="需要" unCheckedChildren="不需要" />
            </Form.Item>
          </Form>
        </Modal>
      ) : null}
    </Space>
  );
}

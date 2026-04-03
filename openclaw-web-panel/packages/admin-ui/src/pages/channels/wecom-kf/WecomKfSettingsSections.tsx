import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined, SaveOutlined } from '@ant-design/icons';
import {
  Alert,
  Button,
  Card,
  Col,
  Empty,
  Form,
  Input,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  Typography,
  type FormInstance,
} from 'antd';
import type { ManagedWecomAccountRecord } from '@openclaw-web-panel/admin-contract';
import { renderDescribedSelectOption } from '../../../components/shared/describedSelect.js';
import { WECOM_DM_POLICY_OPTIONS, WECOM_FIELD_DESCRIPTIONS } from '../../../components/wecom/wecomOptionConfig.js';
import { DEFAULT_ACCOUNT_ID, type WecomKfAccountFormValues, type WecomKfFormValues } from './wecomKfFormUtils.js';
import {
  buildChannelPluginRequiredExtra,
  getChannelPluginBlockedContent,
  getChannelPluginBlockedLabel,
  isChannelPluginReady,
} from '../shared/channelPluginGuard.js';

const { Paragraph, Text } = Typography;

export function WecomKfIntroAlert() {
  return (
    <Alert
      type="info"
      showIcon
      message="企业微信客服"
      description={(
        <div>
          <Paragraph style={{ marginBottom: 6 }}>
            默认配置对应 <Text code>channels.wecom-kf</Text> 顶层字段，命名账号对应{' '}
            <Text code>channels.wecom-kf.accounts.&lt;accountId&gt;</Text>。
          </Paragraph>
          <Paragraph style={{ marginBottom: 0 }}>
            适合分别维护多个客服入口的 Webhook、客服账号 ID 与主动发信凭证。
          </Paragraph>
        </div>
      )}
    />
  );
}

export function WecomKfDefaultConfigCard(props: {
  defaultForm: FormInstance<WecomKfFormValues>;
  loading: boolean;
  defaultAccountId: string;
  defaultAccountOptions: Array<{ value: string; label: string }>;
  canSendActive?: boolean;
  pluginInstalled?: boolean;
  pluginEnabled?: boolean;
  pluginName?: string;
  adminUrl?: string;
  onOpenChannelPlugins?: () => void;
  onRefresh: () => void;
  onDelete: () => void;
  onSave: () => void;
}) {
  const {
    defaultForm,
    loading,
    defaultAccountId,
    defaultAccountOptions,
    canSendActive,
    pluginInstalled,
    pluginEnabled,
    pluginName,
    adminUrl,
    onOpenChannelPlugins,
    onRefresh,
    onDelete,
    onSave,
  } = props;

  return (
    <Card
      title="默认配置"
      extra={(
        <Space>
          {adminUrl ? (
            <Button href={adminUrl} target="_blank" rel="noreferrer">
              打开官方后台
            </Button>
          ) : null}
          <Button icon={<ReloadOutlined />} onClick={onRefresh} loading={loading}>
            刷新
          </Button>
          <Popconfirm
            title="确认删除企业微信客服配置？"
            description="只会删除 channels.wecom-kf，不会影响其它渠道。"
            onConfirm={onDelete}
            okText="删除"
            cancelText="取消"
          >
            <Button danger icon={<DeleteOutlined />}>
              删除配置
            </Button>
          </Popconfirm>
          <Button type="primary" icon={<SaveOutlined />} onClick={onSave}>
            保存默认配置
          </Button>
        </Space>
      )}
    >
      <Form form={defaultForm} layout="vertical">
        <Row gutter={16}>
          <Col span={12}>
            {isChannelPluginReady({ pluginInstalled, pluginEnabled }) ? (
            <Form.Item
              name="enabled"
              label="启用渠道"
              valuePropName="checked"
              extra={buildChannelPluginRequiredExtra(WECOM_FIELD_DESCRIPTIONS.enabled, {
                pluginInstalled,
                pluginName,
                onOpenChannelPlugins,
              })}
            >
              <Switch checkedChildren="启用" unCheckedChildren="禁用" disabled={pluginInstalled === false} />
            </Form.Item>
            ) : (
              <Form.Item
                label={getChannelPluginBlockedLabel({
                  pluginInstalled,
                  pluginEnabled,
                  pluginName,
                  onOpenChannelPlugins,
                })}
                extra={buildChannelPluginRequiredExtra(null, {
                  pluginInstalled,
                  pluginEnabled,
                  pluginName,
                  onOpenChannelPlugins,
                })}
              >
                {getChannelPluginBlockedContent({
                  pluginInstalled,
                  pluginEnabled,
                  pluginName,
                  onOpenChannelPlugins,
                })}
              </Form.Item>
            )}
          </Col>
          <Col span={12}>
            <Form.Item
              name="defaultAccount"
              label="默认发信账号"
              extra={WECOM_FIELD_DESCRIPTIONS.defaultAccount}
            >
              <Select options={defaultAccountOptions} />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="name" label="显示名称" extra={WECOM_FIELD_DESCRIPTIONS.name}>
              <Input placeholder="例如：微信客服主账号" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="dmPolicy" label="私聊策略" extra={WECOM_FIELD_DESCRIPTIONS.dmPolicy}>
              <Select options={WECOM_DM_POLICY_OPTIONS} optionRender={renderDescribedSelectOption} />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="corpId" label="Corp ID" extra={WECOM_FIELD_DESCRIPTIONS.corpId}>
              <Input placeholder="企业微信 Corp ID" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="corpSecret" label="Corp Secret" extra={WECOM_FIELD_DESCRIPTIONS.corpSecret}>
              <Input.Password placeholder="用于主动发信与拉消息" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="openKfId" label="Open KF ID" extra={WECOM_FIELD_DESCRIPTIONS.openKfId}>
              <Input placeholder="客服账号 ID (open_kfid)" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="apiBaseUrl" label="API Base URL" extra={WECOM_FIELD_DESCRIPTIONS.apiBaseUrl}>
              <Input placeholder="留空使用默认企业微信 API 地址" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="webhookPath" label="Webhook Path" extra={WECOM_FIELD_DESCRIPTIONS.webhookPath}>
              <Input placeholder="/wecom-kf" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="welcomeText" label="欢迎语" extra={WECOM_FIELD_DESCRIPTIONS.welcomeText}>
              <Input placeholder="可选，首次接入时发送的欢迎语" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="token" label="Token" extra={WECOM_FIELD_DESCRIPTIONS.token}>
              <Input.Password placeholder="企业微信回调 Token" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="encodingAESKey"
              label="EncodingAESKey"
              extra={WECOM_FIELD_DESCRIPTIONS.encodingAESKey}
            >
              <Input.Password placeholder="企业微信回调 EncodingAESKey" />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item name="allowFromText" label="允许用户列表" extra={WECOM_FIELD_DESCRIPTIONS.allowFromText}>
          <Input.TextArea rows={4} placeholder="每行一个 external_userid，也支持逗号分隔" />
        </Form.Item>
      </Form>
    </Card>
  );
}

function buildColumns(params: {
  onEditAccount: (account: ManagedWecomAccountRecord) => void;
  onDeleteAccount: (accountId: string) => void;
  onToggleEnabled: (accountId: string, enabled: boolean) => void;
}) {
  return [
    {
      title: '账号 ID',
      dataIndex: 'accountId',
      key: 'accountId',
      width: 200,
      render: (value: string, record: ManagedWecomAccountRecord) => (
        <Space>
          <Text strong>{value}</Text>
          {record.defaultSelected ? <Tag color="processing">默认</Tag> : null}
          {record.configured ? <Tag color="success">已配置</Tag> : <Tag>待补全</Tag>}
        </Space>
      ),
    },
    {
      title: '名称',
      key: 'name',
      render: (_: unknown, record: ManagedWecomAccountRecord) => String(record.effective.name || '-'),
    },
    {
      title: 'Webhook',
      key: 'webhookPath',
      render: (_: unknown, record: ManagedWecomAccountRecord) => String(record.effective.webhookPath || '/wecom-kf'),
    },
    {
      title: '主动发信',
      key: 'canSendActive',
      width: 110,
      render: (_: unknown, record: ManagedWecomAccountRecord) =>
        record.canSendActive ? <Tag color="success">可用</Tag> : <Tag>待补全</Tag>,
    },
    {
      title: '启用',
      key: 'enabled',
      width: 100,
      render: (_: unknown, record: ManagedWecomAccountRecord) => (
        <Switch
          checked={(record.effective.enabled as boolean | undefined) ?? true}
          onChange={(checked) => params.onToggleEnabled(record.accountId, checked)}
        />
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 180,
      render: (_: unknown, record: ManagedWecomAccountRecord) => (
        <Space size="small">
          <Button type="text" icon={<EditOutlined />} onClick={() => params.onEditAccount(record)}>
            编辑
          </Button>
          <Popconfirm
            title="确认删除企业微信客服账号？"
            description={`将删除账号 ${record.accountId} 的独立配置。`}
            onConfirm={() => params.onDeleteAccount(record.accountId)}
            okText="删除"
            cancelText="取消"
          >
            <Button type="text" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];
}

export function WecomKfAccountsCard(props: {
  accounts: ManagedWecomAccountRecord[];
  loading: boolean;
  onRefresh: () => void;
  onAddAccount: () => void;
  onEditAccount: (account: ManagedWecomAccountRecord) => void;
  onDeleteAccount: (accountId: string) => void;
  onToggleEnabled: (accountId: string, enabled: boolean) => void;
}) {
  return (
    <Card
      title="多账号管理"
      extra={(
        <Space>
          <Button icon={<ReloadOutlined />} onClick={props.onRefresh} loading={props.loading}>
            刷新账号
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={props.onAddAccount}>
            添加账号
          </Button>
        </Space>
      )}
    >
      <Table
        rowKey="accountId"
        columns={buildColumns(props)}
        dataSource={props.accounts}
        loading={props.loading}
        pagination={false}
        locale={{
          emptyText: (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无命名账号，默认配置仍然可以单独生效。" />
          ),
        }}
      />
    </Card>
  );
}

export function WecomKfAccountModal(props: {
  accountForm: FormInstance<WecomKfAccountFormValues>;
  open: boolean;
  editingAccount: ManagedWecomAccountRecord | null;
  onCancel: () => void;
  onSave: () => void;
}) {
  const { accountForm, open, editingAccount, onCancel, onSave } = props;

  return (
    <Modal
      title={editingAccount ? `编辑账号 - ${editingAccount.accountId}` : '添加企业微信客服账号'}
      open={open}
      onOk={onSave}
      onCancel={onCancel}
      width={780}
      destroyOnClose
    >
      <Form form={accountForm} layout="vertical" preserve={false}>
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
          message="命名账号会独立保存到 channels.wecom-kf.accounts"
          description="命名账号可以只覆盖差异字段，未填写的内容仍可继承默认配置。"
        />

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="accountId"
              label="账号 ID"
              rules={[
                { required: true, message: '请输入账号 ID' },
                { pattern: /^[a-zA-Z0-9_-]+$/, message: '只允许字母、数字、下划线和中划线' },
                {
                  validator: async (_rule, value) => {
                    if (String(value || '').trim().toLowerCase() === DEFAULT_ACCOUNT_ID) {
                      throw new Error('default 保留给默认配置使用');
                    }
                  },
                },
              ]}
            >
              <Input placeholder="例如：support" disabled={Boolean(editingAccount)} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="enabled"
              label="启用账号"
              valuePropName="checked"
              extra={WECOM_FIELD_DESCRIPTIONS.enabled}
            >
              <Switch checkedChildren="启用" unCheckedChildren="禁用" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="name" label="显示名称" extra={WECOM_FIELD_DESCRIPTIONS.name}>
              <Input />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="dmPolicy" label="私聊策略" extra={WECOM_FIELD_DESCRIPTIONS.dmPolicy}>
              <Select options={WECOM_DM_POLICY_OPTIONS} optionRender={renderDescribedSelectOption} />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="corpId" label="Corp ID" extra={WECOM_FIELD_DESCRIPTIONS.corpId}>
              <Input />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="corpSecret" label="Corp Secret" extra={WECOM_FIELD_DESCRIPTIONS.corpSecret}>
              <Input.Password />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="openKfId" label="Open KF ID" extra={WECOM_FIELD_DESCRIPTIONS.openKfId}>
              <Input />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="apiBaseUrl" label="API Base URL" extra={WECOM_FIELD_DESCRIPTIONS.apiBaseUrl}>
              <Input />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="webhookPath" label="Webhook Path" extra={WECOM_FIELD_DESCRIPTIONS.webhookPath}>
              <Input placeholder="/wecom-kf-support" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="welcomeText" label="欢迎语" extra={WECOM_FIELD_DESCRIPTIONS.welcomeText}>
              <Input />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="token" label="Token" extra={WECOM_FIELD_DESCRIPTIONS.token}>
              <Input.Password />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="encodingAESKey"
              label="EncodingAESKey"
              extra={WECOM_FIELD_DESCRIPTIONS.encodingAESKey}
            >
              <Input.Password />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item name="allowFromText" label="允许用户列表" extra={WECOM_FIELD_DESCRIPTIONS.allowFromText}>
          <Input.TextArea rows={4} placeholder="每行一个 external_userid，也支持逗号分隔" />
        </Form.Item>
      </Form>
    </Modal>
  );
}

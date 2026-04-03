import {
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  ReloadOutlined,
  SaveOutlined,
} from '@ant-design/icons';
import {
  Alert,
  Button,
  Card,
  Col,
  Divider,
  Empty,
  Form,
  Input,
  InputNumber,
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
  type TableColumnsType,
} from 'antd';
import type { WechatMpAccountRecord } from '@openclaw-web-panel/admin-contract';
import { renderDescribedSelectOption } from '../../../components/shared/describedSelect.js';
import {
  WECHAT_MP_ACTIVE_DELIVERY_OPTIONS,
  WECHAT_MP_DM_POLICY_OPTIONS,
  WECHAT_MP_FIELD_DESCRIPTIONS,
  WECHAT_MP_MESSAGE_MODE_OPTIONS,
  WECHAT_MP_REPLY_MODE_OPTIONS,
} from '../../../components/wechat-mp/wechatMpOptionConfig.js';
import type { WechatMpAccountFormValues, WechatMpBaseFormValues } from './wechatMpFormUtils.js';
import {
  buildChannelPluginRequiredExtra,
  getChannelPluginBlockedContent,
  getChannelPluginBlockedLabel,
  isChannelPluginReady,
} from '../shared/channelPluginGuard.js';

const { Paragraph, Text } = Typography;

export function WechatMpIntroAlert() {
  return (
    <Alert
      type="info"
      showIcon
      message="微信公众号配置"
      description={(
        <div>
          <Paragraph style={{ marginBottom: 6 }}>
            这里维护 <Text code>channels.wechat-mp</Text>，命名账号写入{' '}
            <Text code>channels.wechat-mp.accounts.&lt;accountId&gt;</Text>。
          </Paragraph>
          <Paragraph style={{ marginBottom: 0 }}>
            默认配置用于根账号和继承项；多账号切换、路由与工作空间仍然在其它页面维护。
          </Paragraph>
        </div>
      )}
    />
  );
}

export function WechatMpDefaultConfigCard(props: {
  defaultForm: FormInstance<WechatMpBaseFormValues>;
  loading: boolean;
  defaultAccountId: string;
  defaultAccount: WechatMpAccountRecord | null;
  defaultAccountOptions: Array<{ value: string; label: string }>;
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
    defaultAccount,
    defaultAccountOptions,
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
            title="确认删除公众号渠道配置？"
            description="会删除整个 channels.wechat-mp 节点。"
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
          <Col span={8}>
            {isChannelPluginReady({ pluginInstalled, pluginEnabled }) ? (
              <Form.Item name="enabled" label="启用渠道" valuePropName="checked" extra={WECHAT_MP_FIELD_DESCRIPTIONS.enabled}>
                <Switch checkedChildren="启用" unCheckedChildren="禁用" />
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
          <Col span={8}>
            <Form.Item name="defaultAccount" label="默认发送账号" extra={WECHAT_MP_FIELD_DESCRIPTIONS.defaultAccount}>
              <Select options={defaultAccountOptions} />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              name="renderMarkdown"
              label="渲染 Markdown"
              valuePropName="checked"
              extra={WECHAT_MP_FIELD_DESCRIPTIONS.renderMarkdown}
            >
              <Switch checkedChildren="启用" unCheckedChildren="关闭" />
            </Form.Item>
          </Col>
        </Row>

        <Divider orientation="left">基础接入</Divider>

        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="name" label="显示名称" extra={WECHAT_MP_FIELD_DESCRIPTIONS.name}>
              <Input placeholder="例如：主公众号" />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="appId" label="App ID" extra={WECHAT_MP_FIELD_DESCRIPTIONS.appId}>
              <Input />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="appSecret" label="App Secret" extra={WECHAT_MP_FIELD_DESCRIPTIONS.appSecret}>
              <Input.Password />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="token" label="Token" extra={WECHAT_MP_FIELD_DESCRIPTIONS.token}>
              <Input />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              name="encodingAESKey"
              label="EncodingAESKey"
              extra={WECHAT_MP_FIELD_DESCRIPTIONS.encodingAESKey}
            >
              <Input.Password />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="webhookPath" label="Webhook Path" extra={WECHAT_MP_FIELD_DESCRIPTIONS.webhookPath}>
              <Input placeholder="/wechat-mp" />
            </Form.Item>
          </Col>
        </Row>

        <Divider orientation="left">消息模式</Divider>

        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="messageMode" label="消息模式" extra={WECHAT_MP_FIELD_DESCRIPTIONS.messageMode}>
              <Select options={WECHAT_MP_MESSAGE_MODE_OPTIONS} optionRender={renderDescribedSelectOption} />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="replyMode" label="回复模式" extra={WECHAT_MP_FIELD_DESCRIPTIONS.replyMode}>
              <Select options={WECHAT_MP_REPLY_MODE_OPTIONS} optionRender={renderDescribedSelectOption} />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              name="activeDeliveryMode"
              label="主动发送模式"
              extra={WECHAT_MP_FIELD_DESCRIPTIONS.activeDeliveryMode}
            >
              <Select options={WECHAT_MP_ACTIVE_DELIVERY_OPTIONS} optionRender={renderDescribedSelectOption} />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="dmPolicy" label="消息接入策略" extra={WECHAT_MP_FIELD_DESCRIPTIONS.dmPolicy}>
              <Select options={WECHAT_MP_DM_POLICY_OPTIONS} optionRender={renderDescribedSelectOption} />
            </Form.Item>
          </Col>
          <Col span={16}>
            <Form.Item name="welcomeText" label="欢迎语" extra={WECHAT_MP_FIELD_DESCRIPTIONS.welcomeText}>
              <Input placeholder="例如：你好，欢迎关注。" />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item name="allowFromText" label="allowFrom" extra={WECHAT_MP_FIELD_DESCRIPTIONS.allowFromText}>
          <Input.TextArea rows={4} placeholder="每行一个 openid，支持逗号分隔" />
        </Form.Item>

        <Divider orientation="left">重试配置</Divider>

        <Row gutter={16}>
          <Col span={6}>
            <Form.Item name="retryMaxRetries" label="最大重试次数" extra={WECHAT_MP_FIELD_DESCRIPTIONS.retryMaxRetries}>
              <InputNumber style={{ width: '100%' }} min={0} />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item
              name="retryInitialDelay"
              label="初始延迟(ms)"
              extra={WECHAT_MP_FIELD_DESCRIPTIONS.retryInitialDelay}
            >
              <InputNumber style={{ width: '100%' }} min={0} />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name="retryMaxDelay" label="最大延迟(ms)" extra={WECHAT_MP_FIELD_DESCRIPTIONS.retryMaxDelay}>
              <InputNumber style={{ width: '100%' }} min={0} />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item
              name="retryBackoffMultiplier"
              label="退避倍数"
              extra={WECHAT_MP_FIELD_DESCRIPTIONS.retryBackoffMultiplier}
            >
              <InputNumber style={{ width: '100%' }} min={0} step={0.1} />
            </Form.Item>
          </Col>
        </Row>

        <Divider orientation="left">语音转写 ASR</Divider>

        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="asrEnabled" label="启用 ASR" valuePropName="checked" extra={WECHAT_MP_FIELD_DESCRIPTIONS.asrEnabled}>
              <Switch checkedChildren="启用" unCheckedChildren="禁用" />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="asrAppId" label="ASR AppId" extra={WECHAT_MP_FIELD_DESCRIPTIONS.asrAppId}>
              <Input />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="asrEngineType" label="ASR EngineType" extra={WECHAT_MP_FIELD_DESCRIPTIONS.asrEngineType}>
              <Input placeholder="16k_zh" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="asrSecretId" label="ASR SecretId" extra={WECHAT_MP_FIELD_DESCRIPTIONS.asrSecretId}>
              <Input.Password />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="asrSecretKey" label="ASR SecretKey" extra={WECHAT_MP_FIELD_DESCRIPTIONS.asrSecretKey}>
              <Input.Password />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="asrTimeoutMs" label="ASR Timeout(ms)" extra={WECHAT_MP_FIELD_DESCRIPTIONS.asrTimeoutMs}>
              <InputNumber style={{ width: '100%' }} min={0} />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Card>
  );
}

function buildColumns(params: {
  onEditAccount: (account: WechatMpAccountRecord) => void;
  onDeleteAccount: (accountId: string) => void;
  onToggleEnabled: (accountId: string, enabled: boolean) => void;
}): TableColumnsType<WechatMpAccountRecord> {
  return [
    {
      title: '账号 ID',
      dataIndex: 'accountId',
      key: 'accountId',
      width: 220,
      render: (value: string, record) => (
        <Space>
          <Text strong>{value}</Text>
          {record.defaultSelected ? <Tag color="processing">当前默认</Tag> : null}
          {record.configured ? <Tag color="success">已配置</Tag> : <Tag>待补全</Tag>}
        </Space>
      ),
    },
    {
      title: '名称',
      key: 'name',
      render: (_value, record) => String(record.effective.name || '-'),
    },
    {
      title: 'Webhook',
      key: 'webhookPath',
      render: (_value, record) => String(record.effective.webhookPath || '/wechat-mp'),
    },
    {
      title: '主动发送',
      key: 'canSendActive',
      width: 110,
      render: (_value, record) => (record.canSendActive ? <Tag color="success">可用</Tag> : <Tag>待补全</Tag>),
    },
    {
      title: '启用',
      key: 'enabled',
      width: 100,
      render: (_value, record) => (
        <Switch
          checked={(record.effective.enabled as boolean | undefined) ?? true}
          onChange={(checked) => params.onToggleEnabled(record.accountId, checked)}
        />
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 220,
      render: (_value, record) => (
        <Space size="small">
          <Button type="text" icon={<EditOutlined />} onClick={() => params.onEditAccount(record)}>
            编辑
          </Button>
          <Popconfirm
            title="确认删除公众号账号？"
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

export function WechatMpAccountsCard(props: {
  accounts: WechatMpAccountRecord[];
  loading: boolean;
  onRefresh: () => void;
  onAddAccount: () => void;
  onEditAccount: (account: WechatMpAccountRecord) => void;
  onDeleteAccount: (accountId: string) => void;
  onToggleEnabled: (accountId: string, enabled: boolean) => void;
}) {
  const columns = buildColumns(props);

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
        columns={columns}
        dataSource={props.accounts}
        loading={props.loading}
        pagination={false}
        locale={{
          emptyText: (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无命名账号，当前仍可只使用默认根配置。" />
          ),
        }}
      />
    </Card>
  );
}

export function WechatMpAccountModal(props: {
  accountForm: FormInstance<WechatMpAccountFormValues>;
  open: boolean;
  editingAccount: WechatMpAccountRecord | null;
  onCancel: () => void;
  onSave: () => void;
}) {
  const { accountForm, open, editingAccount, onCancel, onSave } = props;

  return (
    <Modal
      title={editingAccount ? `编辑账号 - ${editingAccount.accountId}` : '添加公众号账号'}
      open={open}
      onOk={onSave}
      onCancel={onCancel}
      width={960}
      destroyOnClose
    >
      <Form form={accountForm} layout="vertical" preserve={false}>
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
          message="命名账号会写入 channels.wechat-mp.accounts"
          description="命名账号可覆盖默认根配置中的 appId、token、消息模式与 ASR 等字段，未填写字段会沿用默认配置。"
        />

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="accountId"
              label="账号 ID"
              extra={WECHAT_MP_FIELD_DESCRIPTIONS.accountId}
              rules={[
                { required: true, message: '请输入账号 ID' },
                { pattern: /^[a-zA-Z0-9_-]+$/, message: '只能包含字母、数字、下划线和中划线' },
                {
                  validator: async (_rule, value) => {
                    if (String(value || '').trim().toLowerCase() === 'default') {
                      throw new Error('default 保留给默认配置使用');
                    }
                  },
                },
              ]}
            >
              <Input placeholder="例如：service" disabled={Boolean(editingAccount)} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="name" label="显示名称" extra={WECHAT_MP_FIELD_DESCRIPTIONS.name}>
              <Input placeholder="例如：客服公众号" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="enabled" label="启用账号" valuePropName="checked" extra={WECHAT_MP_FIELD_DESCRIPTIONS.enabled}>
              <Switch checkedChildren="启用" unCheckedChildren="禁用" />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              name="renderMarkdown"
              label="渲染 Markdown"
              valuePropName="checked"
              extra={WECHAT_MP_FIELD_DESCRIPTIONS.renderMarkdown}
            >
              <Switch checkedChildren="启用" unCheckedChildren="关闭" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="appId" label="App ID" extra={WECHAT_MP_FIELD_DESCRIPTIONS.appId}>
              <Input />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="appSecret" label="App Secret" extra={WECHAT_MP_FIELD_DESCRIPTIONS.appSecret}>
              <Input.Password />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="token" label="Token" extra={WECHAT_MP_FIELD_DESCRIPTIONS.token}>
              <Input />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={8}>
            <Form.Item
              name="encodingAESKey"
              label="EncodingAESKey"
              extra={WECHAT_MP_FIELD_DESCRIPTIONS.encodingAESKey}
            >
              <Input.Password />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="webhookPath" label="Webhook Path" extra={WECHAT_MP_FIELD_DESCRIPTIONS.webhookPath}>
              <Input />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="welcomeText" label="欢迎语" extra={WECHAT_MP_FIELD_DESCRIPTIONS.welcomeText}>
              <Input />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="messageMode" label="消息模式" extra={WECHAT_MP_FIELD_DESCRIPTIONS.messageMode}>
              <Select options={WECHAT_MP_MESSAGE_MODE_OPTIONS} optionRender={renderDescribedSelectOption} />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="replyMode" label="回复模式" extra={WECHAT_MP_FIELD_DESCRIPTIONS.replyMode}>
              <Select options={WECHAT_MP_REPLY_MODE_OPTIONS} optionRender={renderDescribedSelectOption} />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              name="activeDeliveryMode"
              label="主动发送模式"
              extra={WECHAT_MP_FIELD_DESCRIPTIONS.activeDeliveryMode}
            >
              <Select options={WECHAT_MP_ACTIVE_DELIVERY_OPTIONS} optionRender={renderDescribedSelectOption} />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="dmPolicy" label="消息接入策略" extra={WECHAT_MP_FIELD_DESCRIPTIONS.dmPolicy}>
              <Select options={WECHAT_MP_DM_POLICY_OPTIONS} optionRender={renderDescribedSelectOption} />
            </Form.Item>
          </Col>
          <Col span={16}>
            <Form.Item name="allowFromText" label="allowFrom" extra={WECHAT_MP_FIELD_DESCRIPTIONS.allowFromText}>
              <Input.TextArea rows={3} />
            </Form.Item>
          </Col>
        </Row>

        <Divider orientation="left">重试配置</Divider>

        <Row gutter={16}>
          <Col span={6}>
            <Form.Item name="retryMaxRetries" label="最大重试次数" extra={WECHAT_MP_FIELD_DESCRIPTIONS.retryMaxRetries}>
              <InputNumber style={{ width: '100%' }} min={0} />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item
              name="retryInitialDelay"
              label="初始延迟(ms)"
              extra={WECHAT_MP_FIELD_DESCRIPTIONS.retryInitialDelay}
            >
              <InputNumber style={{ width: '100%' }} min={0} />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item name="retryMaxDelay" label="最大延迟(ms)" extra={WECHAT_MP_FIELD_DESCRIPTIONS.retryMaxDelay}>
              <InputNumber style={{ width: '100%' }} min={0} />
            </Form.Item>
          </Col>
          <Col span={6}>
            <Form.Item
              name="retryBackoffMultiplier"
              label="退避倍数"
              extra={WECHAT_MP_FIELD_DESCRIPTIONS.retryBackoffMultiplier}
            >
              <InputNumber style={{ width: '100%' }} min={0} step={0.1} />
            </Form.Item>
          </Col>
        </Row>

        <Divider orientation="left">语音转写 ASR</Divider>

        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="asrEnabled" label="启用 ASR" valuePropName="checked" extra={WECHAT_MP_FIELD_DESCRIPTIONS.asrEnabled}>
              <Switch checkedChildren="启用" unCheckedChildren="禁用" />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="asrAppId" label="ASR AppId" extra={WECHAT_MP_FIELD_DESCRIPTIONS.asrAppId}>
              <Input />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="asrEngineType" label="ASR EngineType" extra={WECHAT_MP_FIELD_DESCRIPTIONS.asrEngineType}>
              <Input />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="asrSecretId" label="ASR SecretId" extra={WECHAT_MP_FIELD_DESCRIPTIONS.asrSecretId}>
              <Input.Password />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="asrSecretKey" label="ASR SecretKey" extra={WECHAT_MP_FIELD_DESCRIPTIONS.asrSecretKey}>
              <Input.Password />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="asrTimeoutMs" label="ASR Timeout(ms)" extra={WECHAT_MP_FIELD_DESCRIPTIONS.asrTimeoutMs}>
              <InputNumber style={{ width: '100%' }} min={0} />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
}

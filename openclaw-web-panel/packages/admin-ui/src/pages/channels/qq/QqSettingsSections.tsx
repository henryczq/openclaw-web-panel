import {
  ClearOutlined,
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
import type { ManagedQqAccountRecord } from '@openclaw-web-panel/admin-contract';
import {
  DEFAULT_ACCOUNT_ID,
  DM_POLICY_OPTIONS,
  type QqAccountFormValues,
  type QqBaseFormValues,
} from './qqFormUtils.js';
import { listToText } from '../../../components/qq/qqFormUtils.js';
import {
  buildChannelPluginRequiredExtra,
  getChannelPluginBlockedContent,
  getChannelPluginBlockedLabel,
  isChannelPluginReady,
} from '../shared/channelPluginGuard.js';

const { Paragraph, Text } = Typography;

export function QqIntroAlert() {
  return (
    <Alert
      type="info"
      showIcon
      message="QQ Bot 配置"
      description={(
        <div>
          <Paragraph style={{ marginBottom: 6 }}>
            默认配置对应 <Text code>channels.qqbot</Text> 顶层字段，命名账号对应{' '}
            <Text code>channels.qqbot.accounts.&lt;accountId&gt;</Text>。
          </Paragraph>
          <Paragraph style={{ marginBottom: 0 }}>
            Web 端这里先对齐桌面端的 QQ 账号管理方式，工作空间和消息路由仍在“路由与工作空间”里维护。
          </Paragraph>
        </div>
      )}
    />
  );
}

export function QqFallbackAlert() {
  return (
    <Alert
      type="warning"
      showIcon
      message="当前没有顶层 default 账号"
      description="你现在是纯多账号模式。插件仍然可用，但建议在路由规则里明确绑定 accountId。"
    />
  );
}

export function QqDefaultConfigCard(props: {
  defaultForm: FormInstance<QqBaseFormValues>;
  loading: boolean;
  canClearDefault: boolean;
  pluginInstalled?: boolean;
  pluginEnabled?: boolean;
  pluginName?: string;
  adminUrl?: string;
  onOpenChannelPlugins?: () => void;
  onRefresh: () => void;
  onClearDefault: () => void;
  onDeleteChannel: () => void;
  onSave: () => void;
}) {
  const {
    defaultForm,
    loading,
    canClearDefault,
    pluginInstalled,
    pluginEnabled,
    pluginName,
    adminUrl,
    onOpenChannelPlugins,
    onRefresh,
    onClearDefault,
    onDeleteChannel,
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
            title="确认清空默认配置？"
            description="只会清空 channels.qqbot 顶层默认字段，不会删除命名账号。"
            onConfirm={onClearDefault}
            okText="清空"
            cancelText="取消"
            disabled={!canClearDefault}
          >
            <Button icon={<ClearOutlined />} disabled={!canClearDefault}>
              清空默认配置
            </Button>
          </Popconfirm>
          <Popconfirm
            title="确认删除 QQ 渠道配置？"
            description="会删除整个 channels.qqbot，包括所有命名账号。"
            onConfirm={onDeleteChannel}
            okText="删除"
            cancelText="取消"
          >
            <Button danger icon={<DeleteOutlined />}>
              删除整个渠道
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
              <Form.Item name="enabled" label="启用默认账号" valuePropName="checked">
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
            <Form.Item name="markdownSupport" label="启用 Markdown" valuePropName="checked">
              <Switch checkedChildren="开启" unCheckedChildren="关闭" />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="dmPolicy" label="私聊策略">
              <Select allowClear options={DM_POLICY_OPTIONS} placeholder="按插件原生字段选填" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="name" label="显示名称">
              <Input placeholder="例如：QQ 主机器人" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="imageServerBaseUrl" label="图片服务地址">
              <Input placeholder="例如：http://your-ip:18765" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="appId" label="App ID">
              <Input placeholder="QQ Bot AppID" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="clientSecret" label="Client Secret">
              <Input.Password placeholder="QQ Bot ClientSecret" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="allowFromText" label="允许执行命令的用户">
              <Input.TextArea rows={4} placeholder="每行一个用户 OpenID，默认建议保留 *" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="systemPrompt" label="系统提示词（System Prompt）">
              <Input.TextArea rows={4} placeholder="会追加到用户消息前，作为默认账号的系统提示词。" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="sttDirectFormatsText" label="STT 直通格式">
              <Input.TextArea rows={3} placeholder="例如：silk, .amr, .wav" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="uploadDirectFormatsText" label="上传直通格式">
              <Input.TextArea rows={3} placeholder="例如：.wav, .mp3, .silk" />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Card>
  );
}

function buildColumns(params: {
  onEditAccount: (account: ManagedQqAccountRecord) => void;
  onDeleteAccount: (accountId: string) => void;
  onToggleEnabled: (accountId: string, enabled: boolean) => void;
}) {
  return [
    {
      title: '账号 ID',
      dataIndex: 'accountId',
      key: 'accountId',
      width: 180,
      render: (value: string, record: ManagedQqAccountRecord) => (
        <Space>
          <Text strong>{value}</Text>
          {record.configured ? <Tag color="success">已配置</Tag> : <Tag>待补全</Tag>}
        </Space>
      ),
    },
    {
      title: '名称',
      key: 'name',
      render: (_: unknown, record: ManagedQqAccountRecord) => String(record.effective.name || '-'),
    },
    {
      title: 'App ID',
      key: 'appId',
      render: (_: unknown, record: ManagedQqAccountRecord) => String(record.effective.appId || '-'),
    },
    {
      title: '允许列表',
      key: 'allowFrom',
      render: (_: unknown, record: ManagedQqAccountRecord) => {
        const value = listToText(record.effective.allowFrom);
        return value ? <Text style={{ whiteSpace: 'pre-wrap' }}>{value}</Text> : '-';
      },
    },
    {
      title: 'Markdown',
      key: 'markdownSupport',
      width: 100,
      render: (_: unknown, record: ManagedQqAccountRecord) =>
        (record.effective.markdownSupport as boolean | undefined) !== false ? (
          <Tag color="processing">开启</Tag>
        ) : (
          <Tag>关闭</Tag>
        ),
    },
    {
      title: '启用',
      key: 'enabled',
      width: 100,
      render: (_: unknown, record: ManagedQqAccountRecord) => (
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
      render: (_: unknown, record: ManagedQqAccountRecord) => (
        <Space size="small">
          <Button type="text" icon={<EditOutlined />} onClick={() => params.onEditAccount(record)}>
            编辑
          </Button>
          <Popconfirm
            title="确认删除 QQ 账号？"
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

export function QqAccountsCard(props: {
  accounts: ManagedQqAccountRecord[];
  loading: boolean;
  onRefresh: () => void;
  onAddAccount: () => void;
  onEditAccount: (account: ManagedQqAccountRecord) => void;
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
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="暂无命名账号，当前仍然可以只使用默认配置。" />
          ),
        }}
      />
    </Card>
  );
}

export function QqAccountModal(props: {
  accountForm: FormInstance<QqAccountFormValues>;
  open: boolean;
  editingAccount: ManagedQqAccountRecord | null;
  onCancel: () => void;
  onSave: () => void;
}) {
  const { accountForm, open, editingAccount, onCancel, onSave } = props;

  return (
    <Modal
      title={editingAccount ? `编辑账号 - ${editingAccount.accountId}` : '添加 QQ 账号'}
      open={open}
      onOk={onSave}
      onCancel={onCancel}
      width={860}
      destroyOnClose
    >
      <Form form={accountForm} layout="vertical" preserve={false}>
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
          message="命名账号会保存到 channels.qqbot.accounts"
          description="这里保存的是插件原生的多账号结构。工作空间和路由绑定仍在“路由与工作空间”页签里管理。"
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
              <Input placeholder="例如：bot2" disabled={Boolean(editingAccount)} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="enabled" label="启用账号" valuePropName="checked">
              <Switch checkedChildren="启用" unCheckedChildren="禁用" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="name" label="显示名称">
              <Input placeholder="例如：QQ 发布号" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="markdownSupport" label="启用 Markdown" valuePropName="checked">
              <Switch checkedChildren="开启" unCheckedChildren="关闭" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="appId"
              label="App ID"
              rules={[{ required: true, message: '请输入 App ID' }]}
            >
              <Input placeholder="QQ Bot AppID" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="clientSecret"
              label="Client Secret"
              rules={[{ required: true, message: '请输入 Client Secret' }]}
            >
              <Input.Password placeholder="QQ Bot ClientSecret" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="dmPolicy" label="私聊策略">
              <Select allowClear options={DM_POLICY_OPTIONS} placeholder="按插件原生字段选填" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="imageServerBaseUrl" label="图片服务地址">
              <Input placeholder="例如：http://your-ip:18765" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="allowFromText" label="允许执行命令的用户">
              <Input.TextArea rows={4} placeholder="每行一个用户 OpenID，默认建议保留 *" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="systemPrompt" label="系统提示词（System Prompt）">
              <Input.TextArea rows={4} placeholder="该账号专属的系统提示词。" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="sttDirectFormatsText" label="STT 直通格式">
              <Input.TextArea rows={3} placeholder="例如：silk, .amr, .wav" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="uploadDirectFormatsText" label="上传直通格式">
              <Input.TextArea rows={3} placeholder="例如：.wav, .mp3, .silk" />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Modal>
  );
}

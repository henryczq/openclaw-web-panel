import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined, SaveOutlined } from '@ant-design/icons';
import {
  Alert,
  Button,
  Card,
  Col,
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
import type { WeixinAccount } from '@openclaw-web-panel/admin-contract';
import { renderDescribedSelectOption } from '../../../components/shared/describedSelect.js';
import {
  WEIXIN_BASE_URL_OPTIONS,
  WEIXIN_CDN_BASE_URL_OPTIONS,
  WEIXIN_CUSTOM_OPTION_VALUE,
  WEIXIN_DEFAULT_BASE_URL,
  WEIXIN_DEFAULT_CDN_BASE_URL,
  WEIXIN_FIELD_DESCRIPTIONS,
} from '../../../components/weixin/weixinOptionConfig.js';
import type { WeixinAccountFormValues, WeixinDefaultFormValues } from './weixinFormUtils.js';
import {
  buildChannelPluginRequiredExtra,
  getChannelPluginBlockedContent,
  getChannelPluginBlockedLabel,
  isChannelPluginReady,
} from '../shared/channelPluginGuard.js';

const { Paragraph, Text } = Typography;

export function WeixinIntroAlert() {
  return (
    <Alert
      type="info"
      showIcon
      message="个人微信配置"
      description={(
        <div>
          <Paragraph style={{ marginBottom: 6 }}>
            这一页维护 <Text code>channels.openclaw-weixin</Text> 及其命名账号覆盖配置，界面内只负责写入配置文件。
          </Paragraph>
          <Paragraph style={{ marginBottom: 6 }}>
            微信扫码登录凭证仍需执行 <Text code>openclaw channels login --channel openclaw-weixin</Text>。命名账号想真正作用到某一个微信号时，账号 ID 需要和实际登录账号一致。
          </Paragraph>
          <Paragraph style={{ marginBottom: 0 }}>
            下面的下拉选项已经抽到独立配置文件维护，后续如果要增加更多地址预设或文字说明，只需要改配置定义即可。
          </Paragraph>
        </div>
      )}
    />
  );
}

export function WeixinDefaultConfigCard(props: {
  defaultForm: FormInstance<WeixinDefaultFormValues>;
  loading: boolean;
  configPath: string;
  defaultBaseUrlPreset?: string;
  defaultCdnBaseUrlPreset?: string;
  pluginInstalled?: boolean;
  pluginEnabled?: boolean;
  pluginName?: string;
  adminUrl?: string;
  onOpenChannelPlugins?: () => void;
  onRefresh: () => void;
  onSave: () => void;
  onBaseUrlPresetChange: (value: string) => void;
  onCdnBaseUrlPresetChange: (value: string) => void;
}) {
  const {
    defaultForm,
    loading,
    configPath,
    defaultBaseUrlPreset,
    defaultCdnBaseUrlPreset,
    pluginInstalled,
    pluginEnabled,
    pluginName,
    adminUrl,
    onOpenChannelPlugins,
    onRefresh,
    onSave,
    onBaseUrlPresetChange,
    onCdnBaseUrlPresetChange,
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
          <Button type="primary" icon={<SaveOutlined />} onClick={onSave} loading={loading}>
            保存默认配置
          </Button>
        </Space>
      )}
    >
      <Space direction="vertical" size={12} style={{ width: '100%' }}>
        <Text type="secondary">当前配置路径: {configPath || '-'}</Text>

        <Form form={defaultForm} layout="vertical">
          <Row gutter={16}>
            <Col span={12}>
              {isChannelPluginReady({ pluginInstalled, pluginEnabled }) ? (
              <Form.Item
                name="enabled"
                label="启用渠道"
                valuePropName="checked"
                extra={buildChannelPluginRequiredExtra(WEIXIN_FIELD_DESCRIPTIONS.enabled, {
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
              <Form.Item name="name" label="显示名称" extra={WEIXIN_FIELD_DESCRIPTIONS.name}>
                <Input placeholder="例如：个人微信主账号" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="baseUrlPreset" label="消息服务地址" extra={WEIXIN_FIELD_DESCRIPTIONS.baseUrl}>
                <Select
                  placeholder="请选择消息服务地址"
                  options={WEIXIN_BASE_URL_OPTIONS}
                  optionRender={renderDescribedSelectOption}
                  onChange={onBaseUrlPresetChange}
                />
              </Form.Item>
              {defaultBaseUrlPreset === WEIXIN_CUSTOM_OPTION_VALUE ? (
                <Form.Item
                  name="baseUrlValue"
                  label="自定义消息服务地址"
                  rules={[{ required: true, message: '请输入自定义消息服务地址' }]}
                >
                  <Input placeholder="https://your-weixin-api.example.com" />
                </Form.Item>
              ) : null}
            </Col>
            <Col span={12}>
              <Form.Item name="cdnBaseUrlPreset" label="媒体 CDN 地址" extra={WEIXIN_FIELD_DESCRIPTIONS.cdnBaseUrl}>
                <Select
                  placeholder="请选择媒体 CDN 地址"
                  options={WEIXIN_CDN_BASE_URL_OPTIONS}
                  optionRender={renderDescribedSelectOption}
                  onChange={onCdnBaseUrlPresetChange}
                />
              </Form.Item>
              {defaultCdnBaseUrlPreset === WEIXIN_CUSTOM_OPTION_VALUE ? (
                <Form.Item
                  name="cdnBaseUrlValue"
                  label="自定义媒体 CDN 地址"
                  rules={[{ required: true, message: '请输入自定义媒体 CDN 地址' }]}
                >
                  <Input placeholder="https://your-weixin-cdn.example.com/c2c" />
                </Form.Item>
              ) : null}
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="routeTag" label="路由标签" extra={WEIXIN_FIELD_DESCRIPTIONS.routeTag}>
                <InputNumber style={{ width: '100%' }} precision={0} placeholder="按需填写整数，例如：1001" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="logUploadUrl" label="日志上传地址" extra={WEIXIN_FIELD_DESCRIPTIONS.logUploadUrl}>
                <Input placeholder="https://example.com/weixin/logs-upload" />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Space>
    </Card>
  );
}

function buildColumns(params: {
  onEditAccount: (account: WeixinAccount) => void;
  onDeleteAccount: (accountId: string) => void;
  onToggleEnabled: (accountId: string, enabled: boolean) => void;
}): TableColumnsType<WeixinAccount> {
  return [
    {
      title: '账号 ID',
      dataIndex: 'accountId',
      key: 'accountId',
      render: (id: string, record: WeixinAccount) => (
        <Space direction="vertical" size={0}>
          <Text strong>{id}</Text>
          {record.name ? <Text type="secondary">{record.name}</Text> : null}
        </Space>
      ),
    },
    {
      title: '状态',
      key: 'status',
      width: 180,
      render: (_: unknown, record: WeixinAccount) => (
        <Space>
          <Tag color={record.configured ? 'success' : 'warning'}>{record.configured ? '配置已保存' : '待补全'}</Tag>
          <Tag color={record.enabled ? 'blue' : 'default'}>{record.enabled ? '启用' : '禁用'}</Tag>
        </Space>
      ),
    },
    {
      title: '服务地址',
      key: 'server',
      render: (_: unknown, record: WeixinAccount) => (
        <Space direction="vertical" size={0}>
          <Text code style={{ fontSize: 12 }}>
            {record.baseUrl || WEIXIN_DEFAULT_BASE_URL}
          </Text>
          <Text code style={{ fontSize: 12 }}>
            {record.cdnBaseUrl || WEIXIN_DEFAULT_CDN_BASE_URL}
          </Text>
        </Space>
      ),
    },
    {
      title: '路由标签',
      dataIndex: 'routeTag',
      key: 'routeTag',
      width: 120,
      render: (tag: number | undefined) => tag ?? '-',
    },
    {
      title: '操作',
      key: 'action',
      width: 220,
      render: (_: unknown, record: WeixinAccount) => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => params.onEditAccount(record)}>
            编辑
          </Button>
          <Popconfirm
            title="确认删除微信账号配置？"
            description={`只会删除 ${record.accountId} 的配置覆盖项，不会删除其它账号。`}
            onConfirm={() => params.onDeleteAccount(record.accountId)}
            okText="删除"
            cancelText="取消"
          >
            <Button size="small" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
          <Switch
            size="small"
            checked={record.enabled}
            checkedChildren="启用"
            unCheckedChildren="禁用"
            onChange={(checked) => params.onToggleEnabled(record.accountId, checked)}
          />
        </Space>
      ),
    },
  ];
}

export function WeixinAccountsCard(props: {
  accounts: WeixinAccount[];
  loading: boolean;
  onRefresh: () => void;
  onAddAccount: () => void;
  onEditAccount: (account: WeixinAccount) => void;
  onDeleteAccount: (accountId: string) => void;
  onToggleEnabled: (accountId: string, enabled: boolean) => void;
}) {
  return (
    <Card
      title="命名账号"
      extra={(
        <Space>
          <Button icon={<ReloadOutlined />} onClick={props.onRefresh} loading={props.loading}>
            刷新
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={props.onAddAccount}>
            添加账号
          </Button>
        </Space>
      )}
    >
      <Table
        rowKey="accountId"
        loading={props.loading}
        dataSource={props.accounts}
        columns={buildColumns(props)}
        pagination={false}
        locale={{
          emptyText: (
            <Empty description="暂无命名账号。默认配置仍然可以单独生效。" image={Empty.PRESENTED_IMAGE_SIMPLE} />
          ),
        }}
      />
    </Card>
  );
}

export function WeixinAccountModal(props: {
  accountForm: FormInstance<WeixinAccountFormValues>;
  open: boolean;
  editingAccount: WeixinAccount | null;
  accountBaseUrlPreset?: string;
  accountCdnBaseUrlPreset?: string;
  onBaseUrlPresetChange: (value: string) => void;
  onCdnBaseUrlPresetChange: (value: string) => void;
  onCancel: () => void;
  onSave: () => void;
}) {
  const {
    accountForm,
    open,
    editingAccount,
    accountBaseUrlPreset,
    accountCdnBaseUrlPreset,
    onBaseUrlPresetChange,
    onCdnBaseUrlPresetChange,
    onCancel,
    onSave,
  } = props;

  return (
    <Modal
      title={editingAccount ? `编辑微信账号 - ${editingAccount.accountId}` : '添加微信账号'}
      open={open}
      onOk={onSave}
      onCancel={onCancel}
      okText="保存"
      cancelText="取消"
      destroyOnHidden
    >
      <Space direction="vertical" size={12} style={{ width: '100%' }}>
        <Alert
          type="warning"
          showIcon
          message="这里保存的是账号覆盖配置"
          description="如果这个账号还没有通过 CLI 扫码登录，当前只会先写入配置，不会自动生成登录凭证。"
        />

        <Form form={accountForm} layout="vertical">
          <Form.Item
            name="accountId"
            label="账号 ID"
            extra={WEIXIN_FIELD_DESCRIPTIONS.accountId}
            rules={[{ required: true, message: '请输入账号 ID' }]}
          >
            <Input
              placeholder="例如：default、wx-main 或扫码登录后的账号 ID"
              disabled={Boolean(editingAccount)}
            />
          </Form.Item>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="enabled"
                label="启用账号"
                valuePropName="checked"
                extra={WEIXIN_FIELD_DESCRIPTIONS.enabled}
              >
                <Switch checkedChildren="启用" unCheckedChildren="禁用" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="name" label="显示名称" extra={WEIXIN_FIELD_DESCRIPTIONS.name}>
                <Input placeholder="例如：个人微信备用号" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="baseUrlPreset" label="消息服务地址" extra={WEIXIN_FIELD_DESCRIPTIONS.baseUrl}>
            <Select
              placeholder="请选择消息服务地址"
              options={WEIXIN_BASE_URL_OPTIONS}
              optionRender={renderDescribedSelectOption}
              onChange={onBaseUrlPresetChange}
            />
          </Form.Item>
          {accountBaseUrlPreset === WEIXIN_CUSTOM_OPTION_VALUE ? (
            <Form.Item
              name="baseUrlValue"
              label="自定义消息服务地址"
              rules={[{ required: true, message: '请输入自定义消息服务地址' }]}
            >
              <Input placeholder="https://your-weixin-api.example.com" />
            </Form.Item>
          ) : null}

          <Form.Item name="cdnBaseUrlPreset" label="媒体 CDN 地址" extra={WEIXIN_FIELD_DESCRIPTIONS.cdnBaseUrl}>
            <Select
              placeholder="请选择媒体 CDN 地址"
              options={WEIXIN_CDN_BASE_URL_OPTIONS}
              optionRender={renderDescribedSelectOption}
              onChange={onCdnBaseUrlPresetChange}
            />
          </Form.Item>
          {accountCdnBaseUrlPreset === WEIXIN_CUSTOM_OPTION_VALUE ? (
            <Form.Item
              name="cdnBaseUrlValue"
              label="自定义媒体 CDN 地址"
              rules={[{ required: true, message: '请输入自定义媒体 CDN 地址' }]}
            >
              <Input placeholder="https://your-weixin-cdn.example.com/c2c" />
            </Form.Item>
          ) : null}

          <Form.Item name="routeTag" label="路由标签" extra={WEIXIN_FIELD_DESCRIPTIONS.routeTag}>
            <InputNumber style={{ width: '100%' }} precision={0} placeholder="按需填写整数，例如：1001" />
          </Form.Item>
        </Form>
      </Space>
    </Modal>
  );
}

import { DeleteOutlined, QrcodeOutlined, ReloadOutlined, SaveOutlined } from '@ant-design/icons';
import {
  Alert,
  Button,
  Card,
  Col,
  Form,
  Input,
  Popconfirm,
  Row,
  Select,
  Space,
  Switch,
  Typography,
  type FormInstance,
} from 'antd';
import { renderDescribedSelectOption } from '../../../components/shared/describedSelect.js';
import {
  WECOM_DM_POLICY_OPTIONS,
  WECOM_FIELD_DESCRIPTIONS,
  WECOM_GROUP_POLICY_OPTIONS,
} from '../../../components/wecom/wecomOptionConfig.js';
import type { WecomBotFormValues } from './wecomBotFormUtils.js';
import {
  buildChannelPluginRequiredExtra,
  getChannelPluginBlockedContent,
  getChannelPluginBlockedLabel,
  isChannelPluginReady,
} from '../shared/channelPluginGuard.js';

const { Paragraph, Text } = Typography;

export function WecomBotIntroAlert() {
  return (
    <Alert
      type="info"
      showIcon
      message="企业微信机器人"
      description={(
        <div>
          <Paragraph style={{ marginBottom: 6 }}>
            这一页对应 <Text code>channels.wecom</Text>，按插件当前能力只维护单账号配置。
          </Paragraph>
          <Paragraph style={{ marginBottom: 0 }}>
            适合管理 <Text code>botId</Text>、<Text code>secret</Text>、私聊 / 群聊策略和 WebSocket 地址等字段。
          </Paragraph>
        </div>
      )}
    />
  );
}

export function WecomBotConfigCard(props: {
  form: FormInstance<WecomBotFormValues>;
  loading: boolean;
  canSendActive?: boolean;
  pluginInstalled?: boolean;
  pluginEnabled?: boolean;
  pluginName?: string;
  adminUrl?: string;
  onOpenChannelPlugins?: () => void;
  onOpenOnboard?: () => void;
  onRefresh: () => void;
  onDelete: () => void;
  onSave: () => void;
}) {
  const {
    form,
    loading,
    canSendActive,
    pluginInstalled,
    pluginEnabled,
    pluginName,
    adminUrl,
    onOpenChannelPlugins,
    onOpenOnboard,
    onRefresh,
    onDelete,
    onSave,
  } = props;

  return (
    <Card
      title="机器人配置"
      extra={(
        <Space>
          {pluginInstalled ? (
            <Button icon={<QrcodeOutlined />} onClick={onOpenOnboard}>
              二维码配置
            </Button>
          ) : null}
          {adminUrl ? (
            <Button href={adminUrl} target="_blank" rel="noreferrer">
              打开官方后台
            </Button>
          ) : null}
          <Button icon={<ReloadOutlined />} onClick={onRefresh} loading={loading}>
            刷新
          </Button>
          <Popconfirm
            title="确认删除企业微信机器人配置？"
            description="只会删除 channels.wecom，不会影响其他渠道配置。"
            onConfirm={onDelete}
            okText="删除"
            cancelText="取消"
          >
            <Button danger icon={<DeleteOutlined />}>
              删除配置
            </Button>
          </Popconfirm>
          <Button type="primary" icon={<SaveOutlined />} onClick={onSave}>
            保存配置
          </Button>
        </Space>
      )}
    >
      <Form form={form} layout="vertical">
        <Row gutter={16}>
          <Col span={12}>
            {isChannelPluginReady({ pluginInstalled, pluginEnabled }) ? (
              <Form.Item
                name="enabled"
                label="启用渠道"
                valuePropName="checked"
                extra={WECOM_FIELD_DESCRIPTIONS.enabled}
              >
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
          <Col span={12}>
            <Form.Item
              name="sendThinkingMessage"
              label="发送“思考中”提示"
              valuePropName="checked"
              extra={WECOM_FIELD_DESCRIPTIONS.sendThinkingMessage}
            >
              <Switch checkedChildren="开启" unCheckedChildren="关闭" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="name" label="显示名称" extra={WECOM_FIELD_DESCRIPTIONS.name}>
              <Input placeholder="例如：企业微信助手" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="websocketUrl" label="WebSocket 地址" extra={WECOM_FIELD_DESCRIPTIONS.websocketUrl}>
              <Input placeholder="wss://openws.work.weixin.qq.com" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item
              name="botId"
              label="Bot ID"
              extra={WECOM_FIELD_DESCRIPTIONS.botId}
              rules={[{ required: true, message: '请输入企业微信 Bot ID' }]}
            >
              <Input placeholder="请输入 Bot ID" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="secret"
              label="Secret"
              extra={WECOM_FIELD_DESCRIPTIONS.secret}
              rules={[{ required: true, message: '请输入企业微信 Secret' }]}
            >
              <Input.Password placeholder="请输入 Secret" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="dmPolicy" label="私聊策略" extra={WECOM_FIELD_DESCRIPTIONS.dmPolicy}>
              <Select options={WECOM_DM_POLICY_OPTIONS} optionRender={renderDescribedSelectOption} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="groupPolicy" label="群聊策略" extra={WECOM_FIELD_DESCRIPTIONS.groupPolicy}>
              <Select options={WECOM_GROUP_POLICY_OPTIONS} optionRender={renderDescribedSelectOption} />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="allowFromText" label="私聊允许列表" extra={WECOM_FIELD_DESCRIPTIONS.allowFromText}>
              <Input.TextArea rows={4} placeholder="每行一个用户 ID，也支持逗号分隔" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="groupAllowFromText" label="群聊允许列表" extra={WECOM_FIELD_DESCRIPTIONS.groupAllowFromText}>
              <Input.TextArea rows={4} placeholder="每行一个群 ID，也支持逗号分隔" />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item name="mediaLocalRootsText" label="本地媒体白名单目录" extra={WECOM_FIELD_DESCRIPTIONS.mediaLocalRootsText}>
          <Input.TextArea rows={4} placeholder="每行一个目录，例如：D:/Downloads" />
        </Form.Item>
      </Form>
    </Card>
  );
}

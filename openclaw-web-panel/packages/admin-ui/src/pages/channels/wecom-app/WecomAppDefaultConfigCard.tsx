import { DeleteOutlined, ReloadOutlined, SaveOutlined } from '@ant-design/icons';
import {
  Button,
  Card,
  Col,
  Divider,
  Form,
  Input,
  InputNumber,
  Popconfirm,
  Row,
  Select,
  Space,
  Switch,
  type FormInstance,
} from 'antd';
import { renderDescribedSelectOption } from '../../../components/shared/describedSelect.js';
import {
  WECOM_DM_POLICY_OPTIONS,
  WECOM_FIELD_DESCRIPTIONS,
  WECOM_GROUP_POLICY_OPTIONS,
  WECOM_VOICE_TRANSCODE_OPTIONS,
} from '../../../components/wecom/wecomOptionConfig.js';
import { DEFAULT_ACCOUNT_ID, type WecomAppFormValues } from './wecomAppFormUtils.js';
import {
  buildChannelPluginRequiredExtra,
  getChannelPluginBlockedContent,
  getChannelPluginBlockedLabel,
  isChannelPluginReady,
} from '../shared/channelPluginGuard.js';

export function WecomAppDefaultConfigCard(props: {
  defaultForm: FormInstance<WecomAppFormValues>;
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
            title="确认删除企业微信应用配置？"
            description="只会删除 channels.wecom-app，不会影响其他渠道。"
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
              label="主动发送默认账号"
              extra={WECOM_FIELD_DESCRIPTIONS.defaultAccount}
            >
              <Select options={defaultAccountOptions} />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="name" label="显示名称" extra={WECOM_FIELD_DESCRIPTIONS.name}>
              <Input placeholder="例如：企业微信应用助手" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item
              name="requireMention"
              label="群内必须 @ 机器人"
              valuePropName="checked"
              extra={WECOM_FIELD_DESCRIPTIONS.requireMention}
            >
              <Switch checkedChildren="是" unCheckedChildren="否" />
            </Form.Item>
          </Col>
        </Row>

        <Divider orientation="left">凭证配置</Divider>

        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="corpId" label="Corp ID" extra={WECOM_FIELD_DESCRIPTIONS.corpId}>
              <Input />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="corpSecret" label="Corp Secret" extra={WECOM_FIELD_DESCRIPTIONS.corpSecret}>
              <Input.Password />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="agentId" label="Agent ID（应用 ID）" extra={WECOM_FIELD_DESCRIPTIONS.agentId}>
              <InputNumber style={{ width: '100%' }} min={0} />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="apiBaseUrl" label="API Base URL" extra={WECOM_FIELD_DESCRIPTIONS.apiBaseUrl}>
              <Input placeholder="留空使用默认企业微信 API 地址" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="receiveId" label="Receive ID" extra={WECOM_FIELD_DESCRIPTIONS.receiveId}>
              <Input placeholder="用于回调验签或消息接收时的目标标识" />
            </Form.Item>
          </Col>
        </Row>

        <Divider orientation="left">Webhook 配置</Divider>

        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="webhookPath" label="Webhook Path" extra={WECOM_FIELD_DESCRIPTIONS.webhookPath}>
              <Input placeholder="/wecom-app" />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="token" label="Token" extra={WECOM_FIELD_DESCRIPTIONS.token}>
              <Input.Password />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              name="encodingAESKey"
              label="EncodingAESKey"
              extra={WECOM_FIELD_DESCRIPTIONS.encodingAESKey}
            >
              <Input.Password />
            </Form.Item>
          </Col>
        </Row>

        <Divider orientation="left">消息策略</Divider>

        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="dmPolicy" label="私聊策略" extra={WECOM_FIELD_DESCRIPTIONS.dmPolicy}>
              <Select options={WECOM_DM_POLICY_OPTIONS} optionRender={renderDescribedSelectOption} />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="groupPolicy" label="群聊策略" extra={WECOM_FIELD_DESCRIPTIONS.groupPolicy}>
              <Select options={WECOM_GROUP_POLICY_OPTIONS} optionRender={renderDescribedSelectOption} />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="maxFileSizeMB" label="最大文件大小 (MB)" extra={WECOM_FIELD_DESCRIPTIONS.maxFileSizeMB}>
              <InputNumber style={{ width: '100%' }} min={1} />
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

        <Form.Item name="welcomeText" label="欢迎语" extra={WECOM_FIELD_DESCRIPTIONS.welcomeText}>
          <Input placeholder="新成员或首次私聊时发送的欢迎语" />
        </Form.Item>

        <Divider orientation="left">入站媒体</Divider>

        <Row gutter={16}>
          <Col span={6}>
            <Form.Item
              name="inboundMediaEnabled"
              label="启用落盘"
              valuePropName="checked"
              extra={WECOM_FIELD_DESCRIPTIONS.inboundMediaEnabled}
            >
              <Switch checkedChildren="启用" unCheckedChildren="禁用" />
            </Form.Item>
          </Col>
          <Col span={10}>
            <Form.Item name="inboundMediaDir" label="落盘目录" extra={WECOM_FIELD_DESCRIPTIONS.inboundMediaDir}>
              <Input />
            </Form.Item>
          </Col>
          <Col span={4}>
            <Form.Item name="inboundMediaMaxBytes" label="最大字节数" extra={WECOM_FIELD_DESCRIPTIONS.inboundMediaMaxBytes}>
              <InputNumber style={{ width: '100%' }} min={0} />
            </Form.Item>
          </Col>
          <Col span={4}>
            <Form.Item name="inboundMediaKeepDays" label="保留天数" extra={WECOM_FIELD_DESCRIPTIONS.inboundMediaKeepDays}>
              <InputNumber style={{ width: '100%' }} min={0} />
            </Form.Item>
          </Col>
        </Row>

        <Divider orientation="left">语音与 ASR</Divider>

        <Row gutter={16}>
          <Col span={8}>
            <Form.Item
              name="voiceTranscodeEnabled"
              label="语音自动转码"
              valuePropName="checked"
              extra={WECOM_FIELD_DESCRIPTIONS.voiceTranscodeEnabled}
            >
              <Switch checkedChildren="启用" unCheckedChildren="禁用" />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              name="voiceTranscodePrefer"
              label="语音首选格式"
              extra={WECOM_FIELD_DESCRIPTIONS.voiceTranscodePrefer}
            >
              <Select options={WECOM_VOICE_TRANSCODE_OPTIONS} optionRender={renderDescribedSelectOption} />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item
              name="asrEnabled"
              label="启用 ASR"
              valuePropName="checked"
              extra={WECOM_FIELD_DESCRIPTIONS.voiceTranscodeEnabled}
            >
              <Switch checkedChildren="启用" unCheckedChildren="禁用" />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="asrAppId" label="ASR App ID" extra={WECOM_FIELD_DESCRIPTIONS.asrAppId}>
              <Input />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="asrSecretId" label="ASR Secret ID" extra={WECOM_FIELD_DESCRIPTIONS.asrSecretId}>
              <Input.Password />
            </Form.Item>
          </Col>
          <Col span={8}>
            <Form.Item name="asrSecretKey" label="ASR Secret Key" extra={WECOM_FIELD_DESCRIPTIONS.asrSecretKey}>
              <Input.Password />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="asrEngineType" label="ASR Engine Type" extra={WECOM_FIELD_DESCRIPTIONS.asrEngineType}>
              <Input />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="asrTimeoutMs" label="ASR Timeout (ms)" extra={WECOM_FIELD_DESCRIPTIONS.asrTimeoutMs}>
              <InputNumber style={{ width: '100%' }} min={0} />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Card>
  );
}

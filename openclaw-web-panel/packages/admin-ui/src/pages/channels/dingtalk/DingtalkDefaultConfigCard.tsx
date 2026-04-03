import {
  DeleteOutlined,
  ReloadOutlined,
  SaveOutlined,
} from '@ant-design/icons';
import {
  Alert,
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
import type { ManagedDingtalkAccountRecord } from '@openclaw-web-panel/admin-contract';
import { renderDescribedSelectOption } from '../../../components/shared/describedSelect.js';
import {
  DINGTALK_DM_POLICY_OPTIONS,
  DINGTALK_FIELD_DESCRIPTIONS,
  DINGTALK_GROUP_POLICY_OPTIONS,
  DINGTALK_GROUP_SESSION_SCOPE_OPTIONS,
} from '../../../components/dingtalk/dingtalkOptionConfig.js';
import type { DingtalkBaseFormValues } from './dingtalkFormUtils.js';
import {
  buildChannelPluginRequiredExtra,
  getChannelPluginBlockedContent,
  getChannelPluginBlockedLabel,
  isChannelPluginReady,
} from '../shared/channelPluginGuard.js';

export function DingtalkDefaultConfigCard(props: {
  defaultForm: FormInstance<DingtalkBaseFormValues>;
  loading: boolean;
  accounts: ManagedDingtalkAccountRecord[];
  defaultAccountId: string;
  defaultAccountOptions: Array<{ value: string; label: string }>;
  hasStructuredDefaultSecret: boolean;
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
    accounts,
    defaultAccountOptions,
    hasStructuredDefaultSecret,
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
            title="确认删除钉钉渠道配置？"
            description="会删除整个 channels.dingtalk-connector 节点。"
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
      <Space direction="vertical" size={12} style={{ width: '100%' }}>
        {hasStructuredDefaultSecret ? (
          <Alert
            type="warning"
            showIcon
            message="当前配置里保存的是结构化 clientSecret"
            description="表单中不会直接展示密钥引用对象。若保持 clientSecret 为空并保存，系统会保留现有结构化密钥配置。"
          />
        ) : null}

        <Form form={defaultForm} layout="vertical">
          <Row gutter={16}>
            <Col span={8}>
              {isChannelPluginReady({ pluginInstalled, pluginEnabled }) ? (
                <Form.Item
                  name="enabled"
                  label="启用渠道"
                  valuePropName="checked"
                  extra={DINGTALK_FIELD_DESCRIPTIONS.enabled}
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
            <Col span={8}>
              <Form.Item
                name="enableMediaUpload"
                label="启用媒体上传"
                valuePropName="checked"
                extra={DINGTALK_FIELD_DESCRIPTIONS.enableMediaUpload}
              >
                <Switch checkedChildren="启用" unCheckedChildren="禁用" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="defaultAccount"
                label="主动发送默认账号"
                extra={DINGTALK_FIELD_DESCRIPTIONS.defaultAccount}
              >
                <Select
                  allowClear
                  placeholder={
                    accounts.length > 0 ? '选择默认发送账号' : '没有命名账号时会使用顶层配置'
                  }
                  options={defaultAccountOptions}
                  disabled={accounts.length === 0}
                />
              </Form.Item>
            </Col>
          </Row>

          <Divider orientation="left">凭证配置</Divider>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="clientId" label="Client ID" extra={DINGTALK_FIELD_DESCRIPTIONS.clientId}>
                <Input placeholder="例如：dingxxxxxx" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="clientSecret"
                label="Client Secret"
                extra={DINGTALK_FIELD_DESCRIPTIONS.clientSecret}
              >
                <Input.Password placeholder="请输入 AppSecret" />
              </Form.Item>
            </Col>
          </Row>

          <Divider orientation="left">消息策略</Divider>

          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="dmPolicy" label="私聊策略" extra={DINGTALK_FIELD_DESCRIPTIONS.dmPolicy}>
                <Select options={DINGTALK_DM_POLICY_OPTIONS} optionRender={renderDescribedSelectOption} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="groupPolicy" label="群聊策略" extra={DINGTALK_FIELD_DESCRIPTIONS.groupPolicy}>
                <Select options={DINGTALK_GROUP_POLICY_OPTIONS} optionRender={renderDescribedSelectOption} />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="requireMention"
                label="群内必须 @ 机器人"
                valuePropName="checked"
                extra={DINGTALK_FIELD_DESCRIPTIONS.requireMention}
              >
                <Switch checkedChildren="是" unCheckedChildren="否" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="allowFromText" label="私聊 allowFrom" extra={DINGTALK_FIELD_DESCRIPTIONS.allowFromText}>
                <Input.TextArea rows={4} placeholder="每行一个用户 ID，也支持逗号分隔" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="groupAllowFromText"
                label="群聊 groupAllowFrom"
                extra={DINGTALK_FIELD_DESCRIPTIONS.groupAllowFromText}
              >
                <Input.TextArea rows={4} placeholder="每行一个群 conversationId，也支持逗号分隔" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="systemPrompt"
            label="系统提示词（System Prompt）"
            extra={DINGTALK_FIELD_DESCRIPTIONS.systemPrompt}
          >
            <Input.TextArea rows={3} placeholder="留空时使用全局系统提示词" />
          </Form.Item>

          <Divider orientation="left">会话与回复</Divider>

          <Row gutter={16}>
            <Col span={8}>
              <Form.Item
                name="separateSessionByConversation"
                label="按会话拆分 Session"
                valuePropName="checked"
                extra={DINGTALK_FIELD_DESCRIPTIONS.separateSessionByConversation}
              >
                <Switch checkedChildren="开启" unCheckedChildren="关闭" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="sharedMemoryAcrossConversations"
                label="跨会话共享记忆"
                valuePropName="checked"
                extra={DINGTALK_FIELD_DESCRIPTIONS.sharedMemoryAcrossConversations}
              >
                <Switch checkedChildren="开启" unCheckedChildren="关闭" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="groupSessionScope"
                label="群会话范围"
                extra={DINGTALK_FIELD_DESCRIPTIONS.groupSessionScope}
              >
                <Select options={DINGTALK_GROUP_SESSION_SCOPE_OPTIONS} optionRender={renderDescribedSelectOption} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={6}>
              <Form.Item name="historyLimit" label="群历史条数" extra={DINGTALK_FIELD_DESCRIPTIONS.historyLimit}>
                <InputNumber style={{ width: '100%' }} min={0} />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item
                name="dmHistoryLimit"
                label="私聊历史条数"
                extra={DINGTALK_FIELD_DESCRIPTIONS.dmHistoryLimit}
              >
                <InputNumber style={{ width: '100%' }} min={0} />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item
                name="textChunkLimit"
                label="文本分块上限"
                extra={DINGTALK_FIELD_DESCRIPTIONS.textChunkLimit}
              >
                <InputNumber style={{ width: '100%' }} min={1} />
              </Form.Item>
            </Col>
            <Col span={6}>
              <Form.Item
                name="mediaMaxMb"
                label="媒体大小限制 MB"
                extra={DINGTALK_FIELD_DESCRIPTIONS.mediaMaxMb}
              >
                <InputNumber style={{ width: '100%' }} min={0} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={8}>
              <Form.Item
                name="typingIndicator"
                label="发送思考中提示"
                valuePropName="checked"
                extra={DINGTALK_FIELD_DESCRIPTIONS.typingIndicator}
              >
                <Switch checkedChildren="开启" unCheckedChildren="关闭" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                name="resolveSenderNames"
                label="解析发送者名称"
                valuePropName="checked"
                extra={DINGTALK_FIELD_DESCRIPTIONS.resolveSenderNames}
              >
                <Switch checkedChildren="开启" unCheckedChildren="关闭" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="asyncMode" label="异步模式" valuePropName="checked" extra={DINGTALK_FIELD_DESCRIPTIONS.asyncMode}>
                <Switch checkedChildren="开启" unCheckedChildren="关闭" />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item name="ackText" label="收到消息提示语" extra={DINGTALK_FIELD_DESCRIPTIONS.ackText}>
            <Input placeholder="例如：收到，正在处理中..." />
          </Form.Item>

          <Divider orientation="left">工具与调试</Divider>

          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="toolsDocs" label="启用 Docs 工具" valuePropName="checked" extra={DINGTALK_FIELD_DESCRIPTIONS.toolsDocs}>
                <Switch checkedChildren="开启" unCheckedChildren="关闭" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="toolsMedia" label="启用 Media 工具" valuePropName="checked" extra={DINGTALK_FIELD_DESCRIPTIONS.toolsMedia}>
                <Switch checkedChildren="开启" unCheckedChildren="关闭" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item name="debug" label="调试模式" valuePropName="checked" extra={DINGTALK_FIELD_DESCRIPTIONS.debug}>
                <Switch checkedChildren="开启" unCheckedChildren="关闭" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="endpoint" label="Endpoint" extra={DINGTALK_FIELD_DESCRIPTIONS.endpoint}>
                <Input placeholder="留空时使用默认接口地址" />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Space>
    </Card>
  );
}

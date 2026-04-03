import {
  Alert,
  Col,
  Divider,
  Form,
  Input,
  InputNumber,
  Modal,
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
import type { DingtalkAccountFormValues } from './dingtalkFormUtils.js';

export function DingtalkAccountModal(props: {
  accountForm: FormInstance<DingtalkAccountFormValues>;
  open: boolean;
  editingAccount: ManagedDingtalkAccountRecord | null;
  onCancel: () => void;
  onSave: () => void;
  hasStructuredClientSecret: boolean;
}) {
  const { accountForm, open, editingAccount, onCancel, onSave, hasStructuredClientSecret } = props;

  return (
    <Modal
      title={editingAccount ? `编辑账号 - ${editingAccount.accountId}` : '添加钉钉账号'}
      open={open}
      onOk={onSave}
      onCancel={onCancel}
      okText="保存"
      cancelText="取消"
      width={960}
      destroyOnHidden
    >
      <Space direction="vertical" size={12} style={{ width: '100%' }}>
        {hasStructuredClientSecret ? (
          <Alert
            type="warning"
            showIcon
            message="当前账号保存的是结构化 clientSecret"
            description="如果保持 clientSecret 为空并保存，系统会继续保留现有的结构化密钥配置。"
          />
        ) : null}

        <Form form={accountForm} layout="vertical" preserve={false}>
          <Alert
            type="warning"
            showIcon
            style={{ marginBottom: 16 }}
            message="命名账号会写入 channels.dingtalk-connector.accounts"
            description="命名账号主要用于多机器人或多业务线接入。代理路由、工作空间和账号绑定仍在“路由与工作空间”中维护。"
          />

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item
                name="accountId"
                label="账号 ID"
                extra="只能包含字母、数字、下划线和中划线。"
                rules={[
                  { required: true, message: '请输入账号 ID' },
                  { pattern: /^[a-zA-Z0-9_-]+$/, message: '只能包含字母、数字、下划线和中划线' },
                  {
                    validator: async (_rule, value) => {
                      if (String(value || '').trim().toLowerCase() === 'default') {
                        throw new Error('default 保留给默认配置，请换一个账号 ID');
                      }
                    },
                  },
                ]}
              >
                <Input placeholder="例如：support" disabled={Boolean(editingAccount)} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="name" label="显示名称" extra={DINGTALK_FIELD_DESCRIPTIONS.accountName}>
                <Input placeholder="例如：客服机器人" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={8}>
              <Form.Item name="enabled" label="启用账号" valuePropName="checked" extra={DINGTALK_FIELD_DESCRIPTIONS.enabled}>
                <Switch checkedChildren="启用" unCheckedChildren="禁用" />
              </Form.Item>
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
                name="requireMention"
                label="群内必须 @ 机器人"
                valuePropName="checked"
                extra={DINGTALK_FIELD_DESCRIPTIONS.requireMention}
              >
                <Switch checkedChildren="是" unCheckedChildren="否" />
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
                name="groupSessionScope"
                label="群会话范围"
                extra={DINGTALK_FIELD_DESCRIPTIONS.groupSessionScope}
              >
                <Select options={DINGTALK_GROUP_SESSION_SCOPE_OPTIONS} optionRender={renderDescribedSelectOption} />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="allowFromText" label="私聊 allowFrom" extra={DINGTALK_FIELD_DESCRIPTIONS.allowFromText}>
                <Input.TextArea rows={3} />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item
                name="groupAllowFromText"
                label="群聊 groupAllowFrom"
                extra={DINGTALK_FIELD_DESCRIPTIONS.groupAllowFromText}
              >
                <Input.TextArea rows={3} />
              </Form.Item>
            </Col>
          </Row>

          <Form.Item
            name="systemPrompt"
            label="系统提示词（System Prompt）"
            extra={DINGTALK_FIELD_DESCRIPTIONS.systemPrompt}
          >
            <Input.TextArea rows={3} />
          </Form.Item>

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
              <Form.Item name="asyncMode" label="异步模式" valuePropName="checked" extra={DINGTALK_FIELD_DESCRIPTIONS.asyncMode}>
                <Switch checkedChildren="开启" unCheckedChildren="关闭" />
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
              <Form.Item name="debug" label="调试模式" valuePropName="checked" extra={DINGTALK_FIELD_DESCRIPTIONS.debug}>
                <Switch checkedChildren="开启" unCheckedChildren="关闭" />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="ackText" label="收到消息提示语" extra={DINGTALK_FIELD_DESCRIPTIONS.ackText}>
                <Input />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="endpoint" label="Endpoint" extra={DINGTALK_FIELD_DESCRIPTIONS.endpoint}>
                <Input />
              </Form.Item>
            </Col>
          </Row>

          <Row gutter={16}>
            <Col span={12}>
              <Form.Item name="toolsDocs" label="启用 Docs 工具" valuePropName="checked" extra={DINGTALK_FIELD_DESCRIPTIONS.toolsDocs}>
                <Switch checkedChildren="开启" unCheckedChildren="关闭" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item name="toolsMedia" label="启用 Media 工具" valuePropName="checked" extra={DINGTALK_FIELD_DESCRIPTIONS.toolsMedia}>
                <Switch checkedChildren="开启" unCheckedChildren="关闭" />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Space>
    </Modal>
  );
}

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
  Switch,
  type FormInstance,
} from 'antd';
import type { ManagedWecomAccountRecord } from '@openclaw-web-panel/admin-contract';
import { renderDescribedSelectOption } from '../../../components/shared/describedSelect.js';
import {
  WECOM_DM_POLICY_OPTIONS,
  WECOM_FIELD_DESCRIPTIONS,
  WECOM_GROUP_POLICY_OPTIONS,
  WECOM_VOICE_TRANSCODE_OPTIONS,
} from '../../../components/wecom/wecomOptionConfig.js';
import { DEFAULT_ACCOUNT_ID, type WecomAppAccountFormValues } from './wecomAppFormUtils.js';

export function WecomAppAccountModal(props: {
  accountForm: FormInstance<WecomAppAccountFormValues>;
  open: boolean;
  editingAccount: ManagedWecomAccountRecord | null;
  onCancel: () => void;
  onSave: () => void;
}) {
  const { accountForm, open, editingAccount, onCancel, onSave } = props;

  return (
    <Modal
      title={editingAccount ? `编辑账号 - ${editingAccount.accountId}` : '添加企业微信应用账号'}
      open={open}
      onOk={onSave}
      onCancel={onCancel}
      okText="保存"
      cancelText="取消"
      width={900}
      destroyOnHidden
    >
      <Form form={accountForm} layout="vertical" preserve={false}>
        <Alert
          type="warning"
          showIcon
          style={{ marginBottom: 16 }}
          message="命名账号会独立保存到 channels.wecom-app.accounts"
          description="命名账号可以只覆盖差异字段，没有填写的内容仍会继承默认配置。"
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
              <Input />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="receiveId" label="Receive ID" extra={WECOM_FIELD_DESCRIPTIONS.receiveId}>
              <Input />
            </Form.Item>
          </Col>
        </Row>

        <Divider orientation="left">Webhook 配置</Divider>

        <Row gutter={16}>
          <Col span={8}>
            <Form.Item name="webhookPath" label="Webhook Path" extra={WECOM_FIELD_DESCRIPTIONS.webhookPath}>
              <Input placeholder="/wecom-app-support" />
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
              <Input.TextArea rows={4} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="groupAllowFromText" label="群聊允许列表" extra={WECOM_FIELD_DESCRIPTIONS.groupAllowFromText}>
              <Input.TextArea rows={4} />
            </Form.Item>
          </Col>
        </Row>

        <Form.Item name="welcomeText" label="欢迎语" extra={WECOM_FIELD_DESCRIPTIONS.welcomeText}>
          <Input />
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
              extra={WECOM_FIELD_DESCRIPTIONS.asrEnabled}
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
              extra={WECOM_FIELD_DESCRIPTIONS.asrEnabled}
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
    </Modal>
  );
}

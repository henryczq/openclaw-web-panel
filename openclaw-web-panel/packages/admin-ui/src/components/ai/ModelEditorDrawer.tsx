import { Button, Col, Drawer, Form, Input, InputNumber, Row, Select, Space, Switch } from 'antd';
import type { AiModelInfo, AiSaveInput } from '@openclaw-web-panel/admin-contract';
import { useEffect } from 'react';

const API_OPTIONS = [
  { label: 'OpenAI Chat Completions', value: 'openai-completions' },
  { label: 'OpenAI Responses', value: 'openai-responses' },
];

export function ModelEditorDrawer({
  open,
  editing,
  saving,
  testing,
  onClose,
  onSave,
  onTest,
}: {
  open: boolean;
  editing: AiModelInfo | null;
  saving: boolean;
  testing: boolean;
  onClose: () => void;
  onSave: (values: AiSaveInput) => Promise<void>;
  onTest: (values: AiSaveInput) => Promise<void>;
}) {
  const [form] = Form.useForm<AiSaveInput>();

  useEffect(() => {
    if (!open) {
      return;
    }

    if (editing) {
      form.setFieldsValue({
        providerId: editing.providerId,
        modelId: editing.modelId,
        modelName: editing.name,
        baseUrl: editing.baseUrl || '',
        apiKey: editing.apiKey || '',
        api: editing.api || 'openai-completions',
        contextWindow: editing.contextWindow || 32000,
        maxTokens: editing.maxTokens || 4096,
        reasoning: editing.reasoning || false,
        setDefault: editing.isDefault || false,
      });
      return;
    }

    form.resetFields();
    form.setFieldsValue({
      api: 'openai-completions',
      contextWindow: 32000,
      maxTokens: 4096,
      reasoning: false,
      setDefault: true,
    });
  }, [editing, form, open]);

  return (
    <Drawer
      title={editing ? `编辑模型 ${editing.fullName}` : '新增模型'}
      width={560}
      open={open}
      onClose={onClose}
      destroyOnClose
      extra={(
        <Space>
          <Button
            loading={testing}
            onClick={() => {
              void (async () => {
                try {
                  const values = await form.validateFields();
                  await onTest(values);
                } catch {
                  // Validation errors are handled by the form itself.
                }
              })();
            }}
          >
            测试连接
          </Button>
          <Button
            type="primary"
            loading={saving}
            onClick={() => {
              void (async () => {
                try {
                  const values = await form.validateFields();
                  await onSave(values);
                } catch {
                  // Validation errors are handled by the form itself.
                }
              })();
            }}
          >
            保存
          </Button>
        </Space>
      )}
    >
      <Form form={form} layout="vertical">
        <Form.Item
          name="providerId"
          label="服务商 ID（Provider ID）"
          rules={[{ required: true, message: '请输入服务商 ID（Provider ID）' }]}
        >
          <Input placeholder="例如：deepseek" disabled={Boolean(editing)} />
        </Form.Item>

        <Form.Item name="modelId" label="模型 ID" rules={[{ required: true, message: '请输入模型 ID' }]}>
          <Input placeholder="例如：deepseek-chat" disabled={Boolean(editing)} />
        </Form.Item>

        <Form.Item name="modelName" label="显示名称">
          <Input placeholder="例如：DeepSeek Chat" />
        </Form.Item>

        <Form.Item name="baseUrl" label="Base URL（接口地址）" rules={[{ required: true, message: '请输入 Base URL' }]}>
          <Input placeholder="例如：https://api.example.com/v1" />
        </Form.Item>

        <Form.Item name="apiKey" label="API Key" rules={[{ required: true, message: '请输入 API Key' }]}>
          <Input.Password placeholder="请输入 API Key" />
        </Form.Item>

        <Form.Item name="api" label="API 类型">
          <Select options={API_OPTIONS} />
        </Form.Item>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="contextWindow" label="上下文窗口" rules={[{ required: true, message: '请输入上下文窗口' }]}>
              <InputNumber style={{ width: '100%' }} min={1000} max={2000000} step={1000} />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="maxTokens" label="最大 Tokens" rules={[{ required: true, message: '请输入最大 Tokens' }]}>
              <InputNumber style={{ width: '100%' }} min={100} max={200000} step={100} />
            </Form.Item>
          </Col>
        </Row>

        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="reasoning" label="支持推理" valuePropName="checked">
              <Switch checkedChildren="开启" unCheckedChildren="关闭" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="setDefault" label="设为默认" valuePropName="checked">
              <Switch checkedChildren="默认" unCheckedChildren="仅保存" />
            </Form.Item>
          </Col>
        </Row>
      </Form>
    </Drawer>
  );
}

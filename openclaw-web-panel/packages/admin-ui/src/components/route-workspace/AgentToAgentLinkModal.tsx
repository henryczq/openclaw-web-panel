import { Form, Modal, Select } from 'antd';
import type { FormInstance } from 'antd';
import type { AgentToAgentLinkFormValues } from './types.js';

export function AgentToAgentLinkModal({
  open,
  saving,
  form,
  sourceOptions,
  targetOptions,
  onCancel,
  onSave,
}: {
  open: boolean;
  saving: boolean;
  form: FormInstance<AgentToAgentLinkFormValues>;
  sourceOptions: Array<{ value: string; label: string }>;
  targetOptions: Array<{ value: string; label: string }>;
  onCancel: () => void;
  onSave: () => void;
}) {
  return (
    <Modal
      title="新增跨代理通信"
      open={open}
      onCancel={onCancel}
      onOk={onSave}
      confirmLoading={saving}
      destroyOnClose
    >
      <Form form={form} layout="vertical" preserve={false}>
        <Form.Item
          name="sourceAgentId"
          label="主代理（Source Agent）"
          rules={[{ required: true, message: '请选择主代理' }]}
          extra="保存时会把目标代理写入该主代理的 `subagents.allowAgents`。如果主代理尚未开启调度工具，系统会自动补齐。"
        >
          <Select
            showSearch
            options={sourceOptions}
            placeholder="选择负责调度的主代理"
            optionFilterProp="label"
          />
        </Form.Item>

        <Form.Item
          name="targetAgentId"
          label="子代理（Target Agent）"
          rules={[{ required: true, message: '请选择子代理' }]}
          extra="子代理会成为主代理的可调度目标。"
        >
          <Select
            showSearch
            options={targetOptions}
            placeholder="选择被调度的子代理"
            optionFilterProp="label"
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}

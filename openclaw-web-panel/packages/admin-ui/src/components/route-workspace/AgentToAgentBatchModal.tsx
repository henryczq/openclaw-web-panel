import { Form, Modal, Select, Switch } from 'antd';
import type { FormInstance } from 'antd';
import type { AgentToAgentBatchFormValues, RouteWorkspaceAgent } from './types.js';

export function AgentToAgentBatchModal({
  open,
  saving,
  sourceAgent,
  form,
  targetOptions,
  onCancel,
  onSave,
}: {
  open: boolean;
  saving: boolean;
  sourceAgent: RouteWorkspaceAgent | null;
  form: FormInstance<AgentToAgentBatchFormValues>;
  targetOptions: Array<{ value: string; label: string }>;
  onCancel: () => void;
  onSave: () => void;
}) {
  return (
    <Modal
      title={sourceAgent ? `批量编辑主代理 ${sourceAgent.agentId}` : '批量编辑跨代理通信'}
      open={open}
      onCancel={onCancel}
      onOk={onSave}
      confirmLoading={saving}
      destroyOnClose
    >
      <Form form={form} layout="vertical" preserve={false}>
        <Form.Item name="sourceAgentId" hidden />

        <Form.Item
          name="delegationEnabled"
          label="允许该主代理调度其他代理"
          valuePropName="checked"
          extra="开启后会自动启用该主代理所需的 `sessions_*` 调度工具。"
        >
          <Switch checkedChildren="已启用" unCheckedChildren="未启用" />
        </Form.Item>

        <Form.Item
          name="allowedSubagentIds"
          label="子代理列表"
          extra="这里一次维护当前主代理可以调度的全部子代理。保存时会整体覆盖 `subagents.allowAgents`。"
        >
          <Select
            mode="multiple"
            allowClear
            showSearch
            options={targetOptions}
            placeholder="选择一个或多个子代理"
            optionFilterProp="label"
          />
        </Form.Item>
      </Form>
    </Modal>
  );
}

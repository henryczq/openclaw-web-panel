import { Alert, Button, Form, Input, Modal, Select, Space, Switch } from 'antd';
import type { FormInstance } from 'antd';
import type { AgentFormValues, RouteWorkspaceAgent } from './types.js';

export function RouteWorkspaceAgentModal({
  editingAgent,
  agentModalOpen,
  onSave,
  onCancel,
  populateAgentForm,
  savingAgent,
  agentForm,
  agentOptions,
  modelOptions = [],
}: {
  editingAgent: RouteWorkspaceAgent | null;
  agentModalOpen: boolean;
  onSave: () => void;
  onCancel: () => void;
  populateAgentForm: (agent: RouteWorkspaceAgent | null) => void;
  savingAgent: boolean;
  agentForm: FormInstance<AgentFormValues>;
  agentOptions: Array<{ value: string; label: string }>;
  modelOptions?: Array<{ value: string; label: string }>;
}) {
  return (
    <Modal
      title={editingAgent ? `编辑代理 - ${editingAgent.agentId}` : '新增代理'}
      open={agentModalOpen}
      onOk={onSave}
      onCancel={onCancel}
      afterOpenChange={(open) => {
        if (open) {
          populateAgentForm(editingAgent);
        }
      }}
      confirmLoading={savingAgent}
      width={680}
      destroyOnClose
    >
      <Form form={agentForm} layout="vertical" preserve={false}>
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          message="这里维护代理的名称和工作空间"
          description="这里只修改 agents.list 中的代理信息，不会改动具体渠道账号的凭据；如果需要主从代理协作，也可以在这里直接维护调度能力和允许的子代理列表。"
        />

        <Form.Item
          name="agentId"
          label="代理 ID（Agent ID）"
          rules={[
            { required: true, message: '请输入代理 ID（Agent ID）' },
            { pattern: /^[a-zA-Z0-9_-]+$/, message: '只能包含字母、数字、下划线和中划线' },
          ]}
          extra={
            editingAgent
              ? '编辑已有代理时不允许直接修改代理 ID，避免影响已有绑定。'
              : '新增后的代理 ID 会作为路由绑定标识使用。'
          }
        >
          <Input placeholder="例如：main / work / support / gzh" disabled={Boolean(editingAgent)} />
        </Form.Item>

        <Form.Item name="name" label="显示名称">
          <Input placeholder="例如：主助手 / 搜索助手 / 公众号助手" />
        </Form.Item>

        <Form.Item
          name="workspace"
          label="工作空间"
          extra={
            editingAgent
              ? '清空后保存可移除当前 workspace；如果当前是继承默认值，则清空后继续继承默认值。'
              : '可以先留空，后续再配置。'
          }
        >
          <Input allowClear placeholder="例如：~/.openclaw/workspace 或 E:\\OpenClaw\\workspace-work" />
        </Form.Item>

        <Form.Item
          name="modelPrimary"
          label="主模型"
          extra="保存到 agents.list[].model.primary。清空后如果存在全局默认模型，则继续继承默认值。"
        >
          <Select
            allowClear
            showSearch
            optionFilterProp="label"
            placeholder="请选择主模型"
            options={modelOptions}
          />
        </Form.Item>

        <Form.Item
          name="modelFallbacks"
          label="回退模型"
          extra="保存到 agents.list[].model.fallbacks。可选择多个，按顺序作为备用模型。"
        >
          <Select
            mode="multiple"
            allowClear
            showSearch
            optionFilterProp="label"
            placeholder="可选择多个回退模型"
            options={modelOptions}
          />
        </Form.Item>

        <Form.Item
          name="delegationEnabled"
          label="允许调度其他代理"
          valuePropName="checked"
          extra="开启后会自动补齐 `sessions_spawn / sessions_list / sessions_history / sessions_send / session_status`。"
        >
          <Switch checkedChildren="已启用" unCheckedChildren="未启用" />
        </Form.Item>

        <Form.Item
          name="allowedSubagentIds"
          label="可调度子代理"
          extra="对应 `subagents.allowAgents`。可多选已有代理，也可手动输入新 agentId。会自动排除当前代理自身。"
        >
          <Select
            mode="tags"
            allowClear
            placeholder="例如：code-pdmanager、code-dev、code-test"
            options={agentOptions}
            tokenSeparators={[',', ' ']}
          />
        </Form.Item>

        {editingAgent ? (
          <Space style={{ marginBottom: 16 }}>
            <Button
              type="link"
              danger={editingAgent.workspaceSource === 'explicit'}
              style={{ paddingInline: 0 }}
              onClick={() => agentForm.setFieldValue('workspace', '')}
            >
              {editingAgent.workspaceSource === 'explicit' ? '清空当前工作空间' : '恢复为空'}
            </Button>
            <Button
              type="link"
              danger={editingAgent.modelSource === 'explicit'}
              style={{ paddingInline: 0 }}
              onClick={() => {
                agentForm.setFieldValue('modelPrimary', undefined);
                agentForm.setFieldValue('modelFallbacks', []);
              }}
            >
              {editingAgent.modelSource === 'explicit' ? '清空当前模型设置' : '恢复继承模型'}
            </Button>
          </Space>
        ) : null}

        {editingAgent ? (
          <Alert
            type="warning"
            showIcon
            message="这里编辑的是代理的 workspace 和 model 字段"
            description={
              editingAgent.workspaceSource === 'default'
                ? `当前代理正在继承默认工作空间：${editingAgent.effectiveWorkspace || '-'}。如果不修改，将继续继承默认值。`
                : editingAgent.workspaceSource === 'runtime'
                  ? '当前代理没有显式 workspace，运行时会自动回退。'
                  : '当前代理已经配置了显式 workspace。'
            }
          />
        ) : null}
      </Form>
    </Modal>
  );
}

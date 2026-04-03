import { SaveOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Form, Select, Space, Switch, Typography } from 'antd';
import type { FormInstance } from 'antd';
import type { RouteWorkspaceCollaboration } from '@openclaw-web-panel/admin-contract';
import type { CollaborationFormValues } from './types.js';

const SESSIONS_VISIBILITY_OPTIONS = [
  { value: 'self', label: 'self', description: '只能访问当前会话。' },
  { value: 'tree', label: 'tree', description: '只能访问当前会话及其子会话。' },
  { value: 'agent', label: 'agent', description: '只能访问当前 agent 下的会话。' },
  { value: 'all', label: 'all', description: '允许跨 agent 访问和通信。' },
] as const;

export function RouteWorkspaceCollaborationCard({
  collaboration,
  loading,
  saving,
  form,
  agentOptions,
  onSave,
}: {
  collaboration: RouteWorkspaceCollaboration;
  loading: boolean;
  saving: boolean;
  form: FormInstance<CollaborationFormValues>;
  agentOptions: Array<{ value: string; label: string }>;
  onSave: () => void;
}) {
  return (
    <Card
      title="跨代理通信（Agent-to-Agent）"
      extra={(
        <Button type="primary" icon={<SaveOutlined />} onClick={onSave} loading={saving || loading}>
          保存配置
        </Button>
      )}
    >
      <Form form={form} layout="vertical" preserve={false}>
        <Alert
          type="info"
          showIcon
          style={{ marginBottom: 16 }}
          message="这里配置主代理和子代理之间能否跨会话通信"
          description="要实现“项目经理 -> 产品 -> 开发 -> 测试”的链路，通常需要同时满足：`tools.agentToAgent.enabled=true`、`tools.sessions.visibility=all`，以及主代理自身开启 `sessions_*` 调度工具。"
        />

        <Form.Item
          name="enabled"
          label="启用跨代理通信"
          valuePropName="checked"
          extra="对应 `tools.agentToAgent.enabled`。关闭后，不同 agent 之间的 `sessions_send / sessions_history / session_status` 都会被阻止。"
        >
          <Switch checkedChildren="已启用" unCheckedChildren="已关闭" />
        </Form.Item>

        <Form.Item
          name="sessionsVisibility"
          label="Session 可见范围"
          extra="跨代理协同时建议设为 `all`，否则即使 A2A 已开启，也会因为 session 可见范围不足而失败。"
          rules={[{ required: true, message: '请选择 Session 可见范围' }]}
        >
          <Select
            options={SESSIONS_VISIBILITY_OPTIONS.map((item) => ({
              value: item.value,
              label: `${item.label} - ${item.description}`,
            }))}
          />
        </Form.Item>

        <Form.Item
          name="allowPatterns"
          label="允许参与 A2A 的 agent / pattern"
          extra="对应 `tools.agentToAgent.allow`。可以直接选 agentId，也可以手动输入 `*` 或带通配符的 pattern。留空时表示不写 allow，OpenClaw 会按“允许全部”处理。"
        >
          <Select
            mode="tags"
            allowClear
            options={agentOptions}
            tokenSeparators={[',', ' ']}
            placeholder="例如：code-projectmanager、code-dev、*"
          />
        </Form.Item>

        <Space direction="vertical" size={0}>
          <Typography.Text type="secondary">
            当前状态：A2A {collaboration.enabled ? '已启用' : '未启用'}，Session 可见范围为 {collaboration.sessionsVisibility}。
          </Typography.Text>
          <Typography.Text type="secondary">
            {collaboration.allowPatterns.length > 0
              ? `当前 allow 列表：${collaboration.allowPatterns.join(', ')}`
              : '当前 allow 列表为空，表示不限制具体 agent。'}
          </Typography.Text>
        </Space>
      </Form>
    </Card>
  );
}

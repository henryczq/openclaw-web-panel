import { Alert, Space, Typography } from 'antd';
import { useAdminClient } from '../../app/AdminClientContext.js';
import { AgentToAgentPanel } from '../../components/route-workspace/AgentToAgentPanel.js';
import { useAsyncData } from '../../hooks/useAsyncData.js';

const TEXT = {
  title: '跨代理通信',
  desc: '上方按主代理维护调用列表，下方按副代理反查被谁调用；同时可统一配置全局 Agent-to-Agent 开关、可见范围和 allow 列表。',
} as const;

export function AgentToAgentPage({
  onChanged,
}: {
  onChanged?: () => void;
}) {
  const client = useAdminClient();
  const query = useAsyncData(() => client.getRouteWorkspaceState());

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <div>
        <Typography.Title level={2} style={{ marginBottom: 4 }}>
          {TEXT.title}
        </Typography.Title>
        <Typography.Text type="secondary">{TEXT.desc}</Typography.Text>
      </div>

      {query.error ? <Alert type="error" showIcon message={query.error} /> : null}

      {query.data ? (
        <AgentToAgentPanel
          state={query.data}
          loading={query.loading}
          onChanged={async () => {
            await query.reload();
            onChanged?.();
          }}
        />
      ) : null}
    </Space>
  );
}

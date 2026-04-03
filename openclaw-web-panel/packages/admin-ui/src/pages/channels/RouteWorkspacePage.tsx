import { Alert, Space, Typography } from 'antd';
import { useAdminClient } from '../../app/AdminClientContext.js';
import { RouteWorkspacePanel } from '../../components/route-workspace/RouteWorkspacePanel.js';
import { useAsyncData } from '../../hooks/useAsyncData.js';

const TEXT = {
  title: '\u8def\u7531\u4e0e\u5de5\u4f5c\u7a7a\u95f4',
  desc: '\u5148\u7ef4\u62a4\u4ee3\u7406\uff08Agent\uff09\u4e0e\u5de5\u4f5c\u7a7a\u95f4\uff0c\u518d\u628a\u6e20\u9053\u6d88\u606f\u8def\u7531\u5230\u5bf9\u5e94\u4ee3\u7406\u3002\u6e20\u9053\u548c\u8d26\u53f7\u4f1a\u4f18\u5148\u4ece\u73b0\u6709\u914d\u7f6e\u4e2d\u7ed9\u51fa\u53ef\u9009\u9879\u3002',
} as const;

export function RouteWorkspacePage({
  onChanged,
}: {
  onChanged?: () => void;
}) {
  const client = useAdminClient();
  const query = useAsyncData(() => client.getRouteWorkspaceState());
  const aiQuery = useAsyncData(() => client.getAiSnapshot());

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <div>
        <Typography.Title level={2} style={{ marginBottom: 4 }}>
          {TEXT.title}
        </Typography.Title>
        <Typography.Text type="secondary">{TEXT.desc}</Typography.Text>
      </div>

      {query.error ? <Alert type="error" showIcon message={query.error} /> : null}
      {aiQuery.error ? <Alert type="error" showIcon message={aiQuery.error} /> : null}

      {query.data ? (
        <RouteWorkspacePanel
          state={query.data}
          aiSnapshot={aiQuery.data || null}
          loading={query.loading || aiQuery.loading}
          onChanged={async () => {
            await query.reload();
            await aiQuery.reload();
            onChanged?.();
          }}
        />
      ) : null}
    </Space>
  );
}

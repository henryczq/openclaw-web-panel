import { Alert, Space, Typography } from 'antd';
import { useAdminClient } from '../../app/AdminClientContext.js';
import { WorkspaceDocsPanel } from '../../components/workspace-docs/WorkspaceDocsPanel.js';
import { useAsyncData } from '../../hooks/useAsyncData.js';

const TEXT = {
  title: '工作空间文件',
  desc: '查看 openclaw-main 正在使用的 workspace，并按文件或章节编辑 AGENTS.md、USER.md、SOUL.md、IDENTITY.md、TOOLS.md、HEARTBEAT.md、BOOTSTRAP.md。这里也支持直接加载固定中文模板或在线转中文。',
} as const;

export function WorkspaceDocsPage() {
  const client = useAdminClient();
  const query = useAsyncData(() => client.getWorkspaceDocsOverview());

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
        <WorkspaceDocsPanel
          overview={query.data}
          loading={query.loading}
          onReloadOverview={query.reload}
        />
      ) : null}
    </Space>
  );
}

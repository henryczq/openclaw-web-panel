import { Button, Card, Empty, List, Space, Tag, Typography } from 'antd';
import type { WorkspaceDocOverview, WorkspaceSummary } from '@openclaw-web-panel/admin-contract';
import { getWorkspaceSourceLabel } from './workspace-doc-meta.js';

export function WorkspaceDocsListCard({
  overview,
  selectedPath,
  loading,
  onSelect,
}: {
  overview: WorkspaceDocOverview;
  selectedPath: string;
  loading: boolean;
  onSelect: (workspace: WorkspaceSummary) => void;
}) {
  return (
    <Card
      title="工作空间列表"
      extra={<Typography.Text type="secondary">{overview.workspaces.length} 个</Typography.Text>}
      styles={{ body: { padding: 12 } }}
    >
      {overview.workspaces.length === 0 ? (
        <Empty
          image={Empty.PRESENTED_IMAGE_SIMPLE}
          description="还没有发现可管理的工作空间。"
        />
      ) : (
        <List
          loading={loading}
          dataSource={overview.workspaces}
          renderItem={(workspace) => {
            const selected = workspace.workspacePath === selectedPath;
            return (
              <List.Item
                style={{
                  paddingInline: 8,
                  borderRadius: 8,
                  background: selected ? '#f0f7ff' : undefined,
                  border: selected ? '1px solid #91caff' : '1px solid transparent',
                  marginBottom: 8,
                }}
                actions={[
                  <Button key="open" type={selected ? 'primary' : 'default'} size="small" onClick={() => onSelect(workspace)}>
                    {selected ? '当前编辑中' : '进入编辑'}
                  </Button>,
                ]}
              >
                <List.Item.Meta
                  title={(
                    <Space wrap size={[8, 8]}>
                      <span>{workspace.displayName}</span>
                      {workspace.bootstrapPresent ? <Tag color="gold">含 BOOTSTRAP</Tag> : null}
                      {workspace.setupCompleted ? <Tag color="green">已完成初始化</Tag> : <Tag>未标记完成</Tag>}
                    </Space>
                  )}
                  description={(
                    <Space direction="vertical" size={4} style={{ width: '100%' }}>
                      <Typography.Text type="secondary">{workspace.workspacePath}</Typography.Text>
                      <Space wrap size={[6, 6]}>
                        {workspace.sources.map((source) => (
                          <Tag key={source}>{getWorkspaceSourceLabel(source)}</Tag>
                        ))}
                        {workspace.agentIds.map((agentId) => (
                          <Tag key={agentId} color="blue">{agentId}</Tag>
                        ))}
                        <Tag color={workspace.exists ? 'default' : 'red'}>
                          {workspace.exists ? `${workspace.fileCount}/7 文件已存在` : '目录不存在'}
                        </Tag>
                      </Space>
                    </Space>
                  )}
                />
              </List.Item>
            );
          }}
        />
      )}
    </Card>
  );
}

import { PlusOutlined, ReloadOutlined } from '@ant-design/icons';
import { Button, Card, Empty, Space, Table } from 'antd';
import type { TableColumnsType } from 'antd';
import type { RouteWorkspaceAgent } from './types.js';

export function RouteWorkspaceAgentsCard({
  agents,
  loading,
  onRefresh,
  onAddAgent,
  columns,
}: {
  agents: RouteWorkspaceAgent[];
  loading: boolean;
  onRefresh: () => void;
  onAddAgent: () => void;
  columns: TableColumnsType<RouteWorkspaceAgent>;
}) {
  return (
    <Card
      title="代理工作空间（Agent）"
      extra={(
        <Space>
          <Button icon={<ReloadOutlined />} onClick={onRefresh} loading={loading}>
            刷新
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={onAddAgent}>
            新增代理
          </Button>
        </Space>
      )}
    >
      <Table
        rowKey="agentId"
        columns={columns}
        dataSource={agents}
        loading={loading}
        pagination={false}
        scroll={{ x: 860 }}
        locale={{
          emptyText: (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="暂无代理配置。建议先添加代理和工作空间，再配置路由规则。"
            />
          ),
        }}
      />
    </Card>
  );
}

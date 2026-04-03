import { Card, Empty, Space, Table, Tag, Typography } from 'antd';
import type { TableColumnsType } from 'antd';

type TargetSummaryRecord = {
  targetAgentId: string;
  targetAgentName: string;
  sourceAgents: Array<{
    sourceAgentId: string;
    sourceAgentName: string;
    collaborationReady: boolean;
  }>;
};

const { Text } = Typography;

export function AgentToAgentTargetsCard({
  rows,
  loading,
}: {
  rows: TargetSummaryRecord[];
  loading: boolean;
}) {
  const columns: TableColumnsType<TargetSummaryRecord> = [
    {
      title: '被调用代理',
      key: 'target',
      width: 220,
      render: (_value, record) => (
        <Space direction="vertical" size={0}>
          <Text strong>{record.targetAgentName || record.targetAgentId}</Text>
          {record.targetAgentName ? <Text type="secondary">{record.targetAgentId}</Text> : null}
        </Space>
      ),
    },
    {
      title: '调用它的主代理',
      key: 'sources',
      render: (_value, record) => (
        record.sourceAgents.length > 0 ? (
          <Space wrap size={[6, 6]}>
            {record.sourceAgents.map((source) => (
              <Tag key={`${record.targetAgentId}:${source.sourceAgentId}`} color={source.collaborationReady ? 'green' : 'orange'}>
                {source.sourceAgentName || source.sourceAgentId}
              </Tag>
            ))}
          </Space>
        ) : (
          <Text type="secondary">暂无调用方</Text>
        )
      ),
    },
    {
      title: '数量',
      dataIndex: 'sourceAgents',
      key: 'count',
      width: 100,
      render: (sourceAgents: TargetSummaryRecord['sourceAgents']) => sourceAgents.length,
    },
  ];

  return (
    <Card title="跨代理通信（Agent-to-Agent）- 副列表">
      <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
        这里按“被调用方”汇总，方便反查某个副代理当前被哪些主代理使用。
      </Text>
      <Table
        rowKey="targetAgentId"
        loading={loading}
        dataSource={rows}
        columns={columns}
        pagination={false}
        scroll={{ x: 760 }}
        locale={{
          emptyText: (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="当前还没有被调用代理记录。"
            />
          ),
        }}
      />
    </Card>
  );
}

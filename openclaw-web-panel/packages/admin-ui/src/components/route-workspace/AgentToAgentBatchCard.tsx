import { EditOutlined, PlusOutlined } from '@ant-design/icons';
import { Button, Card, Empty, Space, Table, Tag, Typography } from 'antd';
import type { TableColumnsType } from 'antd';
import type { RouteWorkspaceAgent } from './types.js';

const { Text } = Typography;

export function AgentToAgentBatchCard({
  agents,
  loading,
  onAddLink,
  onAddAgent,
  onEditAgentLinks,
}: {
  agents: RouteWorkspaceAgent[];
  loading: boolean;
  onAddLink: () => void;
  onAddAgent: () => void;
  onEditAgentLinks: (agent: RouteWorkspaceAgent) => void;
}) {
  const columns: TableColumnsType<RouteWorkspaceAgent> = [
    {
      title: '主代理',
      key: 'sourceAgent',
      width: 220,
      render: (_value, record) => (
        <Space direction="vertical" size={0}>
          <Text strong>{record.name || record.agentId}</Text>
          {record.name ? <Text type="secondary">{record.agentId}</Text> : null}
        </Space>
      ),
    },
    {
      title: '调度状态',
      key: 'delegation',
      width: 180,
      render: (_value, record) => (
        record.delegationEnabled ? <Tag color="blue">已启用调度</Tag> : <Tag>未启用调度</Tag>
      ),
    },
    {
      title: '子代理',
      key: 'targets',
      render: (_value, record) => (
        record.allowedSubagentIds.length > 0 ? (
          <Space wrap size={[6, 6]}>
            {record.allowedSubagentIds.map((agentId) => (
              <Tag key={`${record.agentId}:${agentId}`}>{agentId}</Tag>
            ))}
          </Space>
        ) : (
          <Text type="secondary">暂无子代理</Text>
        )
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 180,
      render: (_value, record) => (
        <Button type="text" icon={<EditOutlined />} onClick={() => onEditAgentLinks(record)}>
          编辑
        </Button>
      ),
    },
  ];

  return (
    <Card
      title="跨代理通信（Agent-to-Agent）- 主列表"
      extra={(
        <Space>
          <Button onClick={onAddAgent}>
            新建代理
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={onAddLink}>
            新增通信
          </Button>
        </Space>
      )}
    >
      <Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
        这里只显示已经配置了下游调用关系的主代理。点击“编辑”后，可按主代理批量维护被它调用的副代理列表。
      </Text>
      <Table
        rowKey="agentId"
        loading={loading}
        dataSource={agents}
        columns={columns}
        pagination={false}
        scroll={{ x: 860 }}
        locale={{
          emptyText: (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="当前还没有已配置的主代理通信关系。"
            />
          ),
        }}
      />
    </Card>
  );
}

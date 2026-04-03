import { DeleteOutlined, EditOutlined, PlusOutlined } from '@ant-design/icons';
import { Button, Card, Empty, Popconfirm, Space, Table, Tag, Typography } from 'antd';
import type { TableColumnsType } from 'antd';
import type { AgentToAgentLink } from './types.js';

const { Text } = Typography;

export function AgentToAgentLinksCard({
  links,
  loading,
  onAdd,
  onAddAgent,
  onEdit,
  onDelete,
}: {
  links: AgentToAgentLink[];
  loading: boolean;
  onAdd: () => void;
  onAddAgent: () => void;
  onEdit: (link: AgentToAgentLink) => void;
  onDelete: (link: AgentToAgentLink) => void;
}) {
  const columns: TableColumnsType<AgentToAgentLink> = [
    {
      title: '主代理',
      key: 'source',
      width: 220,
      render: (_value, record) => (
        <Space direction="vertical" size={0}>
          <Text strong>{record.sourceAgentName || record.sourceAgentId}</Text>
          {record.sourceAgentName ? <Text type="secondary">{record.sourceAgentId}</Text> : null}
        </Space>
      ),
    },
    {
      title: '子代理',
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
      title: '状态',
      key: 'status',
      render: (_value, record) => (
        <Space direction="vertical" size={0}>
          <Space wrap>
            {record.collaborationReady ? <Tag color="green">可用</Tag> : <Tag color="orange">受限</Tag>}
            {record.sourceDelegationEnabled ? <Tag color="blue">主代理可调度</Tag> : <Tag>未启用调度</Tag>}
          </Space>
          <Text type="secondary">{record.statusText}</Text>
        </Space>
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 180,
      render: (_value, record) => (
        <Space size="small">
          <Button type="text" icon={<EditOutlined />} onClick={() => onEdit(record)}>
            编辑
          </Button>
          <Popconfirm
            title="确认删除跨代理通信"
            description="删除后，主代理将不能再直接调度这个子代理。"
            onConfirm={() => onDelete(record)}
            okText="删除"
            cancelText="取消"
            okButtonProps={{ danger: true }}
          >
            <Button type="text" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];

  return (
    <Card
      title="跨代理通信列表"
      extra={(
        <Space>
          <Button onClick={onAddAgent}>
            新建代理
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={onAdd}>
            新增通信
          </Button>
        </Space>
      )}
    >
      <Table
        rowKey="key"
        loading={loading}
        dataSource={links}
        columns={columns}
        pagination={false}
        scroll={{ x: 920 }}
        locale={{
          emptyText: (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="当前还没有配置主代理 -> 子代理的通信关系。"
            />
          ),
        }}
      />
    </Card>
  );
}

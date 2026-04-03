import { DatabaseOutlined, DeleteOutlined } from '@ant-design/icons';
import { Button, Card, Empty, Popconfirm, Space, Table, Tag, Tooltip, Typography } from 'antd';
import type { AiProviderRow } from './types.js';

export function ProviderListCard({
  providers,
  loading,
  onDelete,
}: {
  providers: AiProviderRow[];
  loading: boolean;
  onDelete: (providerId: string) => void;
}) {
  return (
    <Card
      title={(
        <Space>
          <DatabaseOutlined />
          <span>服务商列表（Provider）</span>
        </Space>
      )}
    >
      {providers.length === 0 ? (
        <Empty description="暂无服务商配置" />
      ) : (
        <Table
          rowKey="providerId"
          loading={loading}
          pagination={false}
          dataSource={providers}
          columns={[
            {
              title: '服务商 ID（Provider ID）',
              dataIndex: 'providerId',
              key: 'providerId',
              render: (value: string, record: AiProviderRow) => (
                <Space>
                  <Typography.Text strong>{value}</Typography.Text>
                  {record.containsDefaultModel ? <Tag color="gold">包含默认模型</Tag> : null}
                </Space>
              ),
            },
            {
              title: 'API 地址',
              dataIndex: 'baseUrl',
              key: 'baseUrl',
              ellipsis: true,
              render: (value: string) => value || '-',
            },
            {
              title: '模型数量',
              dataIndex: 'modelCount',
              key: 'modelCount',
              width: 120,
              render: (value: number) => <Tag color="blue">{value} 个模型</Tag>,
            },
            {
              title: '模型列表',
              dataIndex: 'models',
              key: 'models',
              render: (models: string[]) => (
                <Space size="small" wrap>
                  {models.map((item) => (
                    <Tag key={item}>{item}</Tag>
                  ))}
                </Space>
              ),
            },
            {
              title: '操作',
              key: 'action',
              width: 120,
              render: (_: unknown, record: AiProviderRow) => {
                const disabled = record.isOnlyProvider || record.containsDefaultModel;
                const reason = record.isOnlyProvider
                  ? '最后一个服务商不建议直接删除'
                  : record.containsDefaultModel
                    ? '请先把默认模型切换到其它服务商下再删除'
                    : '';

                const button = (
                  <Button type="text" danger icon={<DeleteOutlined />} disabled={disabled}>
                    删除
                  </Button>
                );

                if (disabled) {
                  return <Tooltip title={reason}>{button}</Tooltip>;
                }

                return (
                  <Popconfirm
                    title="删除服务商"
                    description={`确定要删除服务商 ${record.providerId} 吗？这会删除其下所有模型。`}
                    onConfirm={() => onDelete(record.providerId)}
                    okText="删除"
                    cancelText="取消"
                    okButtonProps={{ danger: true }}
                  >
                    {button}
                  </Popconfirm>
                );
              },
            },
          ]}
        />
      )}
    </Card>
  );
}

import {
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  RobotOutlined,
  StarFilled,
  StarOutlined,
} from '@ant-design/icons';
import { Button, Card, Empty, Popconfirm, Space, Table, Tag, Tooltip, Typography } from 'antd';
import type { AiModelInfo } from '@openclaw-web-panel/admin-contract';

export function ModelListCard({
  models,
  defaultModel,
  loading,
  onCreate,
  onEdit,
  onSetDefault,
  onDelete,
}: {
  models: AiModelInfo[];
  defaultModel: string;
  loading: boolean;
  onCreate: () => void;
  onEdit: (record: AiModelInfo) => void;
  onSetDefault: (record: AiModelInfo) => void;
  onDelete: (record: AiModelInfo) => void;
}) {
  return (
    <Card
      title={(
        <Space>
          <RobotOutlined />
          <span>模型列表</span>
          {defaultModel ? (
            <Tag color="green" style={{ fontWeight: 600 }}>
              默认: {defaultModel}
            </Tag>
          ) : null}
        </Space>
      )}
      extra={(
        <Button type="primary" icon={<PlusOutlined />} onClick={onCreate}>
          新增模型
        </Button>
      )}
    >
      {models.length === 0 ? (
        <Empty description="暂无模型配置" />
      ) : (
        <Table
          rowKey="fullName"
          loading={loading}
          pagination={false}
          dataSource={models}
          scroll={{ x: 1120 }}
          columns={[
            {
              title: '模型',
              key: 'model',
              width: 280,
              render: (_: unknown, record: AiModelInfo) => (
                <Space>
                  <RobotOutlined />
                  <div>
                    <Typography.Text strong>{record.name}</Typography.Text>
                    <br />
                    <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                      {record.fullName}
                    </Typography.Text>
                  </div>
                </Space>
              ),
            },
            {
              title: '服务商',
              dataIndex: 'providerId',
              key: 'providerId',
              width: 140,
            },
            {
              title: 'API 地址',
              dataIndex: 'baseUrl',
              key: 'baseUrl',
              ellipsis: true,
            },
            {
              title: '上下文窗口',
              dataIndex: 'contextWindow',
              key: 'contextWindow',
              width: 120,
              render: (value?: number) => (value ? `${Math.round(value / 1000)}K` : '-'),
            },
            {
              title: '最大 Tokens',
              dataIndex: 'maxTokens',
              key: 'maxTokens',
              width: 120,
              render: (value?: number) => value || '-',
            },
            {
              title: '推理',
              dataIndex: 'reasoning',
              key: 'reasoning',
              width: 90,
              render: (value?: boolean) => (value ? <Tag color="green">开启</Tag> : <Tag>关闭</Tag>),
            },
            {
              title: '默认',
              key: 'default',
              width: 80,
              render: (_: unknown, record: AiModelInfo) =>
                record.fullName === defaultModel ? (
                  <Tooltip title="默认模型">
                    <StarFilled style={{ color: '#52c41a', fontSize: 18 }} />
                  </Tooltip>
                ) : null,
            },
            {
              title: '操作',
              key: 'action',
              width: 180,
              render: (_: unknown, record: AiModelInfo) => (
                <Space size="small">
                  <Tooltip title="设为默认">
                    <Button
                      type="text"
                      icon={<StarOutlined />}
                      onClick={() => onSetDefault(record)}
                      disabled={record.fullName === defaultModel}
                    />
                  </Tooltip>
                  <Tooltip title="编辑">
                    <Button type="text" icon={<EditOutlined />} onClick={() => onEdit(record)} />
                  </Tooltip>
                  <Popconfirm
                    title="删除模型"
                    description={`确定要删除模型 ${record.fullName} 吗？`}
                    onConfirm={() => onDelete(record)}
                    okText="删除"
                    cancelText="取消"
                    okButtonProps={{ danger: true }}
                  >
                    <Button type="text" danger icon={<DeleteOutlined />} />
                  </Popconfirm>
                </Space>
              ),
            },
          ]}
        />
      )}
    </Card>
  );
}

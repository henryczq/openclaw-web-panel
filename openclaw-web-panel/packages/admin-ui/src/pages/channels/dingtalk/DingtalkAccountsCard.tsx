import {
  DeleteOutlined,
  EditOutlined,
  PlusOutlined,
  ReloadOutlined,
} from '@ant-design/icons';
import {
  Button,
  Card,
  Empty,
  Popconfirm,
  Space,
  Switch,
  Table,
  Tag,
  Typography,
  type TableColumnsType,
} from 'antd';
import type { ManagedDingtalkAccountRecord } from '@openclaw-web-panel/admin-contract';

const { Text } = Typography;

function buildColumns(params: {
  onEditAccount: (account: ManagedDingtalkAccountRecord) => void;
  onDeleteAccount: (accountId: string) => void;
  onToggleEnabled: (accountId: string, enabled: boolean) => void;
}): TableColumnsType<ManagedDingtalkAccountRecord> {
  return [
    {
      title: '账号 ID',
      dataIndex: 'accountId',
      key: 'accountId',
      width: 220,
      render: (value: string, record) => (
        <Space>
          <Text strong>{value}</Text>
          {record.defaultSelected ? <Tag color="processing">当前默认</Tag> : null}
          {record.configured ? <Tag color="success">已配置</Tag> : <Tag>待补充</Tag>}
        </Space>
      ),
    },
    {
      title: '名称',
      key: 'name',
      render: (_value, record) => String(record.effective.name || '-'),
    },
    {
      title: 'Client ID',
      key: 'clientId',
      render: (_value, record) => String(record.effective.clientId || '-'),
    },
    {
      title: '消息策略',
      key: 'policy',
      render: (_value, record) => (
        <Space direction="vertical" size={0}>
          <Text type="secondary">私聊: {String(record.effective.dmPolicy || 'open')}</Text>
          <Text type="secondary">群聊: {String(record.effective.groupPolicy || 'open')}</Text>
        </Space>
      ),
    },
    {
      title: '启用',
      key: 'enabled',
      width: 100,
      render: (_value, record) => (
        <Switch
          checked={(record.effective.enabled as boolean | undefined) ?? true}
          onChange={(checked) => params.onToggleEnabled(record.accountId, checked)}
        />
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 220,
      render: (_value, record) => (
        <Space size="small">
          <Button type="text" icon={<EditOutlined />} onClick={() => params.onEditAccount(record)}>
            编辑
          </Button>
          <Popconfirm
            title="确认删除钉钉账号？"
            description={`删除后账号 ${record.accountId} 将不可继续使用。`}
            onConfirm={() => params.onDeleteAccount(record.accountId)}
            okText="删除"
            cancelText="取消"
          >
            <Button type="text" danger icon={<DeleteOutlined />}>
              删除
            </Button>
          </Popconfirm>
        </Space>
      ),
    },
  ];
}

export function DingtalkAccountsCard(props: {
  accounts: ManagedDingtalkAccountRecord[];
  loading: boolean;
  onRefresh: () => void;
  onAddAccount: () => void;
  onEditAccount: (account: ManagedDingtalkAccountRecord) => void;
  onDeleteAccount: (accountId: string) => void;
  onToggleEnabled: (accountId: string, enabled: boolean) => void;
}) {
  const columns = buildColumns(props);

  return (
    <Card
      title="命名账号"
      extra={(
        <Space>
          <Button icon={<ReloadOutlined />} onClick={props.onRefresh} loading={props.loading}>
            刷新账号
          </Button>
          <Button type="primary" icon={<PlusOutlined />} onClick={props.onAddAccount}>
            添加账号
          </Button>
        </Space>
      )}
    >
      <Table
        rowKey="accountId"
        columns={columns}
        dataSource={props.accounts}
        loading={props.loading}
        pagination={false}
        locale={{
          emptyText: (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="还没有命名账号。你可以继续使用默认配置，或者新增一个独立账号。"
            />
          ),
        }}
      />
    </Card>
  );
}

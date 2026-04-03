import { DeleteOutlined, EditOutlined, PlusOutlined, ReloadOutlined } from '@ant-design/icons';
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
} from 'antd';
import type { ManagedWecomAccountRecord } from '@openclaw-web-panel/admin-contract';

const { Text } = Typography;

function buildColumns(params: {
  onEditAccount: (account: ManagedWecomAccountRecord) => void;
  onDeleteAccount: (accountId: string) => void;
  onToggleEnabled: (accountId: string, enabled: boolean) => void;
}) {
  return [
    {
      title: '账号 ID',
      dataIndex: 'accountId',
      key: 'accountId',
      width: 200,
      render: (value: string, record: ManagedWecomAccountRecord) => (
        <Space>
          <Text strong>{value}</Text>
          {record.defaultSelected ? <Tag color="processing">默认</Tag> : null}
          {record.configured ? <Tag color="success">已配置</Tag> : <Tag>待补全</Tag>}
        </Space>
      ),
    },
    {
      title: '名称',
      key: 'name',
      render: (_: unknown, record: ManagedWecomAccountRecord) => String(record.effective.name || '-'),
    },
    {
      title: 'Webhook',
      key: 'webhookPath',
      render: (_: unknown, record: ManagedWecomAccountRecord) => String(record.effective.webhookPath || '/wecom-app'),
    },
    {
      title: '主动发送',
      key: 'canSendActive',
      width: 110,
      render: (_: unknown, record: ManagedWecomAccountRecord) =>
        record.canSendActive ? <Tag color="success">可用</Tag> : <Tag>待补全</Tag>,
    },
    {
      title: '启用',
      key: 'enabled',
      width: 100,
      render: (_: unknown, record: ManagedWecomAccountRecord) => (
        <Switch
          checked={(record.effective.enabled as boolean | undefined) ?? true}
          onChange={(checked) => params.onToggleEnabled(record.accountId, checked)}
        />
      ),
    },
    {
      title: '操作',
      key: 'action',
      width: 180,
      render: (_: unknown, record: ManagedWecomAccountRecord) => (
        <Space size="small">
          <Button type="text" icon={<EditOutlined />} onClick={() => params.onEditAccount(record)}>
            编辑
          </Button>
          <Popconfirm
            title="确认删除企业微信应用账号？"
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

export function WecomAppAccountsCard(props: {
  accounts: ManagedWecomAccountRecord[];
  loading: boolean;
  onRefresh: () => void;
  onAddAccount: () => void;
  onEditAccount: (account: ManagedWecomAccountRecord) => void;
  onDeleteAccount: (accountId: string) => void;
  onToggleEnabled: (accountId: string, enabled: boolean) => void;
}) {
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
        columns={buildColumns(props)}
        dataSource={props.accounts}
        loading={props.loading}
        pagination={false}
        locale={{
          emptyText: (
            <Empty image={Empty.PRESENTED_IMAGE_SIMPLE} description="还没有命名账号，点击右上角可以继续添加。" />
          ),
        }}
      />
    </Card>
  );
}

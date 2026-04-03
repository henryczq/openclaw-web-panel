import { ReloadOutlined } from '@ant-design/icons';
import { Button, Card, Select, Space, Typography } from 'antd';

const { Text } = Typography;

export function RouteWorkspaceFilterCard({
  channelFilter,
  onChannelFilterChange,
  channels,
  onRefresh,
  loading,
}: {
  channelFilter: string;
  onChannelFilterChange: (value: string) => void;
  channels: string[];
  onRefresh: () => void;
  loading: boolean;
}) {
  return (
    <Card
      size="small"
      title="路由筛选"
      extra={(
        <Space>
          <Select
            value={channelFilter}
            onChange={onChannelFilterChange}
            style={{ width: 200 }}
            options={[
              { value: 'all', label: '全部渠道' },
              ...channels.map((item) => ({ value: item, label: item })),
            ]}
          />
          <Button icon={<ReloadOutlined />} onClick={onRefresh} loading={loading}>
            刷新规则
          </Button>
        </Space>
      )}
    >
      <Text type="secondary">先看“账号默认路由”，再看“特殊对象路由”，更容易区分默认去向和例外去向。</Text>
    </Card>
  );
}

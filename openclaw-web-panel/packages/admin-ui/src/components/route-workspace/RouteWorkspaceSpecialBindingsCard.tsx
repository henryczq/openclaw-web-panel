import { PlusOutlined } from '@ant-design/icons';
import { Alert, Button, Card, Empty, Table } from 'antd';
import type { TableColumnsType } from 'antd';
import type { RouteWorkspaceBinding } from './types.js';

export function RouteWorkspaceSpecialBindingsCard({
  bindings,
  loading,
  columns,
  onAddRoute,
}: {
  bindings: RouteWorkspaceBinding[];
  loading: boolean;
  columns: TableColumnsType<RouteWorkspaceBinding>;
  onAddRoute: () => void;
}) {
  return (
    <Card
      title={`特殊对象路由 (${bindings.length})`}
      extra={(
        <Button type="primary" icon={<PlusOutlined />} onClick={onAddRoute}>
          新增特殊路由
        </Button>
      )}
    >
      <Alert
        type="warning"
        showIcon
        style={{ marginBottom: 16 }}
        message="这里展示的是覆盖规则，不是重复规则"
        description="例如“default 账号 -> main”和“default 账号下某个私聊用户 -> work”会同时存在；前者定义默认去向，后者定义例外去向。"
      />
      <Table
        rowKey="bindingId"
        columns={columns}
        dataSource={bindings}
        loading={loading}
        pagination={false}
        scroll={{ x: 1280 }}
        locale={{
          emptyText: (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="暂无特殊对象路由。账号收到的消息会按上方默认路由进入对应代理。"
            />
          ),
        }}
      />
    </Card>
  );
}

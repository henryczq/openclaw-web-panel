import { PlusOutlined } from '@ant-design/icons';
import { Button, Card, Empty, Table } from 'antd';
import type { TableColumnsType } from 'antd';
import type { RouteWorkspaceBinding } from './types.js';

export function RouteWorkspaceDefaultBindingsCard({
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
      title={`账号默认路由 (${bindings.length})`}
      extra={(
        <Button type="primary" icon={<PlusOutlined />} onClick={onAddRoute}>
          新增默认路由
        </Button>
      )}
    >
      <Table
        rowKey="bindingId"
        columns={columns}
        dataSource={bindings}
        loading={loading}
        pagination={false}
        scroll={{ x: 1180 }}
        locale={{
          emptyText: (
            <Empty
              image={Empty.PRESENTED_IMAGE_SIMPLE}
              description="暂无账号默认路由。未命中规则时会回到 OpenClaw 默认路由处理。"
            />
          ),
        }}
      />
    </Card>
  );
}

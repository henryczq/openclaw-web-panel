import { RollbackOutlined } from '@ant-design/icons';
import { Button, Card, Empty, List, Spin } from 'antd';
import type { ConfigBackup } from '@openclaw-web-panel/admin-contract';

export function ConfigBackupsCard({
  backups,
  loading,
  onRestore,
}: {
  backups: ConfigBackup[];
  loading: boolean;
  onRestore: (name: string) => void;
}) {
  return (
    <Card title="备份记录">
      {loading ? (
        <Spin />
      ) : backups.length > 0 ? (
        <List
          dataSource={backups}
          renderItem={(backup) => (
            <List.Item
              actions={[
                <Button
                  key={backup.name}
                  icon={<RollbackOutlined />}
                  onClick={() => onRestore(backup.name)}
                >
                  恢复
                </Button>,
              ]}
            >
              <List.Item.Meta
                title={backup.name}
                description={`${backup.createdAt} · ${backup.size} bytes`}
              />
            </List.Item>
          )}
        />
      ) : (
        <Empty description="暂无备份" />
      )}
    </Card>
  );
}

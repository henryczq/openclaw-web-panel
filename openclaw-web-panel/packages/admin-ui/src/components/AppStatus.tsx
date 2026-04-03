import { Badge, Card, Space, Typography } from 'antd';
import type { AdminMeta } from '@openclaw-web-panel/admin-client';

const LABEL_CURRENT_ENV = '\u5f53\u524d\u73af\u5883';
const LABEL_LOADING = '\u6b63\u5728\u8bfb\u53d6\u5f53\u524d\u73af\u5883';
const LABEL_NO_PATH = '\u5c1a\u672a\u8bfb\u53d6\u914d\u7f6e\u8def\u5f84';

export function AppStatus({
  meta,
  loading,
}: {
  meta: AdminMeta | null;
  loading: boolean;
}) {
  return (
    <Card
      size="small"
      styles={{
        body: {
          padding: 12,
        },
      }}
    >
      <Space direction="vertical" size={4}>
        <Badge
          status={loading ? 'processing' : 'success'}
          text={meta ? `${LABEL_CURRENT_ENV}: ${meta.activeEnvironmentId || 'default'}` : LABEL_LOADING}
        />
        <Typography.Text type="secondary" style={{ fontSize: 12 }}>
          {meta?.configPath || LABEL_NO_PATH}
        </Typography.Text>
      </Space>
    </Card>
  );
}

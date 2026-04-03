import { Space, Tag, Typography } from 'antd';
import type { CachedStateMeta } from '@openclaw-web-panel/admin-contract';

function formatTime(value?: string): string {
  if (!value) {
    return '-';
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString();
}

export function StatusCacheInfo({
  cache,
  staleLabel = '显示的是缓存状态',
}: {
  cache?: CachedStateMeta;
  staleLabel?: string;
}) {
  if (!cache) {
    return null;
  }

  return (
    <Space size={8} wrap>
      {cache.refreshing ? <Tag color="processing">后台刷新中</Tag> : null}
      {cache.stale ? <Tag color="gold">{staleLabel}</Tag> : <Tag color="green">状态最新</Tag>}
      <Typography.Text type="secondary">
        上次同步：{formatTime(cache.refreshedAt)}
      </Typography.Text>
      {cache.lastError ? (
        <Typography.Text type="warning">
          最近刷新失败：{cache.lastError}
        </Typography.Text>
      ) : null}
    </Space>
  );
}

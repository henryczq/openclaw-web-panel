import { Alert, Card, Space, Typography } from 'antd';
import { useAdminClient } from '../app/AdminClientContext.js';
import { useAsyncData } from '../hooks/useAsyncData.js';
import { MarkdownArticle } from './about/MarkdownArticle.js';

const TEXT = {
  title: '\u5173\u4e8e',
} as const;

export function AboutPage() {
  const client = useAdminClient();
  const query = useAsyncData(() => client.getAboutDocument());

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <Typography.Title level={2} style={{ marginBottom: 4 }}>
        {TEXT.title}
      </Typography.Title>

      {query.error ? <Alert type="error" showIcon message={query.error} /> : null}

      {query.data ? (
        <Card>
          <MarkdownArticle markdown={query.data.markdown} />
        </Card>
      ) : null}
    </Space>
  );
}

import { Alert, Space, Tabs, Typography } from 'antd';
import { useAdminClient } from '../app/AdminClientContext.js';
import { useAsyncData } from '../hooks/useAsyncData.js';
import { AiModelManagerTab } from './ai/AiModelManagerTab.js';
import { ProviderQuickSetupTab } from './ai/ProviderQuickSetupTab.js';

const TEXT = {
  title: 'AI \u914d\u7f6e',
  desc: '\u628a\u670d\u52a1\u5546\u5feb\u6377\u63a5\u5165\u4e0e\u670d\u52a1\u5546/\u6a21\u578b\u7ba1\u7406\u62c6\u5f00\u5c55\u793a\uff0c\u65e2\u65b9\u4fbf\u5feb\u901f\u5f55\u5165\uff0c\u4e5f\u4fdd\u7559\u5b8c\u6574\u7684\u6a21\u578b\u7ef4\u62a4\u80fd\u529b\u3002',
  warningTitle: '\u4fdd\u5b58 AI \u914d\u7f6e\u4f1a\u4fee\u6539 OpenClaw \u7684\u6a21\u578b\u548c\u9ed8\u8ba4\u6a21\u578b\u8bbe\u7f6e',
  warningDesc: '\u65e0\u8bba\u662f\u5feb\u6377\u63a5\u5165\u3001\u6a21\u578b\u7f16\u8f91\u3001\u5220\u9664\u670d\u52a1\u5546\uff0c\u8fd8\u662f\u5207\u6362\u9ed8\u8ba4\u6a21\u578b\uff0c\u90fd\u4f1a\u5199\u5165\u5f53\u524d\u73af\u5883\u7684 openclaw.json\u3002\u5efa\u8bae\u5148\u5728\u201c\u914d\u7f6e\u6587\u4ef6\u201d\u9875\u786e\u8ba4\u5907\u4efd\u3002',
  management: '\u670d\u52a1\u5546\u4e0e\u6a21\u578b\u7ba1\u7406',
  quickSetup: '\u670d\u52a1\u5546\u5feb\u6377\u63a5\u5165',
} as const;

export function AiPage() {
  const client = useAdminClient();
  const query = useAsyncData(() => client.getAiSnapshot());

  const reloadSnapshot = async () => {
    await query.reload();
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <div>
        <Typography.Title level={2} style={{ marginBottom: 4 }}>
          {TEXT.title}
        </Typography.Title>
        <Typography.Text type="secondary">{TEXT.desc}</Typography.Text>
      </div>

      <Alert type="warning" showIcon message={TEXT.warningTitle} description={TEXT.warningDesc} />

      {query.error ? <Alert type="error" showIcon message={query.error} /> : null}

      <Tabs
        items={[
          {
            key: 'management',
            label: TEXT.management,
            children: (
              <AiModelManagerTab
                snapshot={query.data || undefined}
                loading={query.loading}
                onChanged={reloadSnapshot}
              />
            ),
          },
          {
            key: 'quick-setup',
            label: TEXT.quickSetup,
            children: (
              <ProviderQuickSetupTab
                snapshot={query.data || undefined}
                onChanged={reloadSnapshot}
              />
            ),
          },
        ]}
      />
    </Space>
  );
}

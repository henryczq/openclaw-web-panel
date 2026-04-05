import { ReloadOutlined, SearchOutlined } from '@ant-design/icons';
import { App, Alert, Button, Card, Empty, List, Space, Statistic, Tabs, Tag, Typography } from 'antd';
import { useState } from 'react';
import type {
  ConfigDiagnosticItem,
  ConfigDiagnosticsState,
  ConfigDiagnosticScope,
} from '@openclaw-web-panel/admin-contract';
import { useAdminClient } from '../app/AdminClientContext.js';
import { ChannelMessageTestPanel } from '../components/diagnostics/ChannelMessageTestPanel.js';
import { StatusCacheInfo } from '../components/status-cache/StatusCacheInfo.js';
import { useAsyncData } from '../hooks/useAsyncData.js';
import { useIsMobile } from '../hooks/useIsMobile.js';

const TEXT = {
  title: '配置诊断',
  desc: '按模块检查当前 openclaw.json 是否缺少关键字段、插件是否安装和加载，以及 gateway 和 agent 是否存在明显风险。',
  runAll: '一键检测',
  reload: '刷新结果',
  configPath: '当前配置路径',
  summaryCard: '检测概览',
  total: '检测项',
  success: '通过',
  warning: '警告',
  error: '错误',
  notInstalled: '未安装',
  idle: '未检测',
  runSingle: '检测',
  checkedAt: '检测时间',
  result: '检测结果',
  details: '检查明细',
  suggestions: '修复建议',
  actionFailed: '检测失败',
  loadingAll: '正在执行全部检测...',
  loadingSingle: '正在执行检测...',
  ai: 'AI 模型',
  channels: '渠道配置',
  agents: '代理（Agent）',
  gateway: 'Gateway',
  diagnosticsTab: '诊断结果',
  testSendTab: '测试发送',
  cacheHint: '当前显示的是缓存诊断快照，重新运行后会覆盖为最新结果。',
} as const;

const GROUPS: Array<{ scope: ConfigDiagnosticScope; title: string }> = [
  { scope: 'ai', title: TEXT.ai },
  { scope: 'channels', title: TEXT.channels },
  { scope: 'agents', title: TEXT.agents },
  { scope: 'gateway', title: TEXT.gateway },
];

type DiagnosticStatusFilter = 'all' | ConfigDiagnosticItem['status'];

const SUMMARY_FILTERS: Array<{
  key: DiagnosticStatusFilter;
  title: string;
  value: (summary?: ConfigDiagnosticsState['summary']) => number;
}> = [
  { key: 'all', title: TEXT.total, value: (summary) => summary?.total || 0 },
  { key: 'success', title: TEXT.success, value: (summary) => summary?.success || 0 },
  { key: 'warning', title: TEXT.warning, value: (summary) => summary?.warning || 0 },
  { key: 'error', title: TEXT.error, value: (summary) => summary?.error || 0 },
  { key: 'not_installed', title: TEXT.notInstalled, value: (summary) => summary?.notInstalled || 0 },
  { key: 'idle', title: TEXT.idle, value: (summary) => summary?.idle || 0 },
];

function getStatusFilterLabel(filter: DiagnosticStatusFilter): string {
  switch (filter) {
    case 'success':
      return TEXT.success;
    case 'warning':
      return TEXT.warning;
    case 'error':
      return TEXT.error;
    case 'not_installed':
      return TEXT.notInstalled;
    case 'idle':
      return TEXT.idle;
    default:
      return TEXT.total;
  }
}

function renderStatusTag(status: ConfigDiagnosticItem['status']) {
  switch (status) {
    case 'success':
      return <Tag color="green">通过</Tag>;
    case 'warning':
      return <Tag color="orange">警告</Tag>;
    case 'error':
      return <Tag color="red">错误</Tag>;
    case 'not_installed':
      return <Tag>未安装</Tag>;
    default:
      return <Tag>未检测</Tag>;
  }
}

function formatCheckedAt(value?: string): string {
  if (!value) {
    return '-';
  }

  const parsed = new Date(value);
  return Number.isNaN(parsed.getTime()) ? value : parsed.toLocaleString();
}

function renderItemResult(item: ConfigDiagnosticItem) {
  return (
    <div style={{ width: '100%', maxWidth: 420 }}>
      <Space direction="vertical" size={8} style={{ width: '100%' }}>
        <div>
          <Typography.Text type="secondary">{TEXT.result}</Typography.Text>
          <div style={{ marginTop: 4 }}>
            {renderStatusTag(item.status)}
            <Typography.Text style={{ marginInlineStart: 8 }}>{item.summary}</Typography.Text>
          </div>
        </div>

        {item.details.length > 0 ? (
          <div>
            <Typography.Text type="secondary">{TEXT.details}</Typography.Text>
            <div style={{ marginTop: 4 }}>
              {item.details.map((detail) => (
                <Typography.Paragraph key={detail} style={{ marginBottom: 4 }}>
                  {detail}
                </Typography.Paragraph>
              ))}
            </div>
          </div>
        ) : null}

        {item.suggestions.length > 0 ? (
          <div>
            <Typography.Text type="secondary">{TEXT.suggestions}</Typography.Text>
            <div style={{ marginTop: 4 }}>
              {item.suggestions.map((suggestion) => (
                <Typography.Paragraph key={suggestion} style={{ marginBottom: 4 }}>
                  {suggestion}
                </Typography.Paragraph>
              ))}
            </div>
          </div>
        ) : null}

        <Typography.Text type="secondary">
          {TEXT.checkedAt}: {formatCheckedAt(item.checkedAt)}
        </Typography.Text>
      </Space>
    </div>
  );
}

export function DiagnosticsPage() {
  const client = useAdminClient();
  const isMobile = useIsMobile();
  const { message } = App.useApp();
  const query = useAsyncData(() => client.getConfigDiagnosticsState());
  const [runningAll, setRunningAll] = useState(false);
  const [runningItemId, setRunningItemId] = useState('');
  const [statusFilter, setStatusFilter] = useState<DiagnosticStatusFilter>('all');

  const reloadSnapshot = async () => {
    query.setData(await client.refreshConfigDiagnosticsState());
  };

  const runChecks = async (checkIds?: string[]) => {
    const loadingText = checkIds && checkIds.length > 0 ? TEXT.loadingSingle : TEXT.loadingAll;
    const hide = message.loading(loadingText, 0);

    try {
      const nextState = await client.runConfigDiagnostics(checkIds);
      query.setData(nextState);
      message.success(checkIds && checkIds.length > 0 ? '检测完成' : '全部检测完成');
    } catch (error) {
      message.error(error instanceof Error ? error.message : TEXT.actionFailed);
    } finally {
      hide();
      setRunningAll(false);
      setRunningItemId('');
    }
  };

  const state = query.data;
  const filteredGroups = GROUPS.map((group) => ({
    ...group,
    items: (state?.items || []).filter((item) => (
      item.scope === group.scope && (statusFilter === 'all' || item.status === statusFilter)
    )),
  })).filter((group) => group.items.length > 0);

  const handleFilterClick = (nextFilter: DiagnosticStatusFilter) => {
    setStatusFilter((current) => {
      if (nextFilter === 'all') {
        return 'all';
      }
      return current === nextFilter ? 'all' : nextFilter;
    });
  };

  const diagnosticsContent = (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {query.error ? <Alert type="error" showIcon message={query.error} /> : null}
      <StatusCacheInfo cache={query.data?.cache} staleLabel={TEXT.cacheHint} />

      <Card
        title={TEXT.summaryCard}
        extra={(
          <Space wrap size={isMobile ? 'small' : 'middle'}>
            <Button
              size={isMobile ? 'small' : 'middle'}
              icon={<ReloadOutlined />}
              onClick={() => void reloadSnapshot()}
              loading={query.loading && !runningAll && !runningItemId}
            >
              {TEXT.reload}
            </Button>
            <Button
              size={isMobile ? 'small' : 'middle'}
              type="primary"
              icon={<SearchOutlined />}
              loading={runningAll}
              onClick={() => {
                setRunningAll(true);
                void runChecks();
              }}
            >
              {TEXT.runAll}
            </Button>
          </Space>
        )}
      >
        <Typography.Text type="secondary">
          {TEXT.configPath}: {state?.configPath || '-'}
        </Typography.Text>
        <Space wrap size={12} style={{ display: 'flex', marginTop: 16 }}>
          {SUMMARY_FILTERS.map((filter) => {
            const active = statusFilter === filter.key;
            return (
              <Card
                key={filter.key}
                size="small"
                hoverable
                onClick={() => handleFilterClick(filter.key)}
                style={{
                  width: isMobile ? 'calc(50% - 6px)' : 132,
                  minWidth: isMobile ? 0 : 132,
                  cursor: 'pointer',
                  borderColor: active ? '#1677ff' : undefined,
                  background: active ? '#f0f5ff' : undefined,
                }}
                bodyStyle={{ padding: '12px 14px' }}
              >
                <Statistic title={filter.title} value={filter.value(state?.summary)} />
              </Card>
            );
          })}
        </Space>
        <Typography.Text type="secondary" style={{ display: 'block', marginTop: 12 }}>
          当前筛选：{getStatusFilterLabel(statusFilter)}
        </Typography.Text>
      </Card>

      {filteredGroups.length > 0 ? filteredGroups.map((group) => (
        <Card key={group.scope} title={group.title}>
          <List
            dataSource={group.items}
            rowKey="id"
            renderItem={(item) => (
              <List.Item style={{ alignItems: 'flex-start' }}>
                <div
                  style={{
                    display: 'flex',
                    flexWrap: 'wrap',
                    gap: isMobile ? 12 : 24,
                    alignItems: 'flex-start',
                    width: '100%',
                    flexDirection: isMobile ? 'column' : 'row',
                  }}
                >
                  <Space direction="vertical" size={10} style={{ flex: '0 1 520px', minWidth: isMobile ? 0 : 260, width: isMobile ? '100%' : undefined }}>
                    <Space wrap>
                      <Typography.Text strong>{item.title}</Typography.Text>
                      <Button
                        size="small"
                        loading={runningItemId === item.id}
                        onClick={() => {
                          setRunningItemId(item.id);
                          void runChecks([item.id]);
                        }}
                      >
                        {TEXT.runSingle}
                      </Button>
                    </Space>
                    <Typography.Text type="secondary">{item.description}</Typography.Text>
                  </Space>
                  <div style={{ flex: '0 1 420px', minWidth: isMobile ? 0 : 280, width: isMobile ? '100%' : undefined }}>
                    {renderItemResult(item)}
                  </div>
                </div>
              </List.Item>
            )}
          />
        </Card>
      )) : (
        <Card>
          <Empty description={`当前“${getStatusFilterLabel(statusFilter)}”筛选下没有检测项`} />
        </Card>
      )}
    </Space>
  );

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <div>
        <Typography.Title level={2} style={{ marginBottom: 4 }}>
          {TEXT.title}
        </Typography.Title>
        <Typography.Text type="secondary">{TEXT.desc}</Typography.Text>
      </div>

      <Tabs
        size={isMobile ? 'small' : 'middle'}
        items={[
          {
            key: 'diagnostics',
            label: TEXT.diagnosticsTab,
            children: diagnosticsContent,
          },
          {
            key: 'test-send',
            label: TEXT.testSendTab,
            children: <ChannelMessageTestPanel />,
          },
        ]}
      />
    </Space>
  );
}

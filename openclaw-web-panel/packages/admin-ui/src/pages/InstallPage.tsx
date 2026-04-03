import { App, Alert, Button, Card, Descriptions, Space, Switch, Tag, Typography } from 'antd';
import { useEffect, useState } from 'react';
import type { InstallActionResult, InstallDependencyStatus } from '@openclaw-web-panel/admin-contract';
import { useAdminClient } from '../app/AdminClientContext.js';
import { StatusCacheInfo } from '../components/status-cache/StatusCacheInfo.js';
import { useAsyncData } from '../hooks/useAsyncData.js';

const TEXT = {
  title: '\u4e00\u952e\u5b89\u88c5',
  desc: '\u8fd9\u91cc\u7684\u547d\u4ee4\u4f1a\u76f4\u63a5\u8fd0\u884c\u5728\u5f53\u524d web panel \u670d\u52a1\u6240\u5728\u4e3b\u673a\u4e0a\uff0c\u9002\u5408\u505a\u73af\u5883\u68c0\u67e5\u3001OpenClaw \u5b89\u88c5/\u5347\u7ea7\u3001\u914d\u7f6e\u6587\u4ef6\u521d\u59cb\u5316\u548c\u7f51\u5173\u63a7\u5236\u3002',
  hostSide: '\u90e8\u7f72\u4e3b\u673a\u4fa7\u64cd\u4f5c',
  hostSideDesc: '\u5982\u679c\u4f60\u7684 web panel \u8dd1\u5728\u8fdc\u7a0b Ubuntu \u4e0a\uff0c\u90a3\u4e48\u8fd9\u91cc\u63a7\u5236\u7684\u4e5f\u662f\u90a3\u53f0 Ubuntu\uff1b\u5982\u679c\u8dd1\u5728\u672c\u5730 Windows \u4e0a\uff0c\u8fd9\u91cc\u63a7\u5236\u7684\u5c31\u662f\u672c\u673a\u3002',
  refresh: '\u5237\u65b0\u72b6\u6001',
  stateCard: '\u73af\u5883\u72b6\u6001',
  quickActions: '\u5feb\u6377\u64cd\u4f5c',
  manualCommands: '\u547d\u4ee4\u53c2\u8003',
  lastResult: '\u6700\u8fd1\u4e00\u6b21\u6267\u884c\u7ed3\u679c',
  platform: '\u5e73\u53f0',
  arch: '\u67b6\u6784',
  configPath: '\u914d\u7f6e\u8def\u5f84',
  configFile: '\u914d\u7f6e\u6587\u4ef6',
  configExists: '\u5df2\u5b58\u5728',
  configMissing: '\u672a\u521b\u5efa',
  gateway: 'Gateway',
  gatewayPort: 'Gateway \u7aef\u53e3',
  running: '\u8fd0\u884c\u4e2d',
  installedIdle: '\u5df2\u5b89\u88c5\u672a\u8fd0\u884c',
  notInstalled: '\u672a\u68c0\u6d4b\u5230\u670d\u52a1',
  node: 'Node.js',
  npm: 'npm',
  git: 'Git',
  openclaw: 'OpenClaw',
  configureMirror: '\u914d\u7f6e Git \u955c\u50cf',
  useMirror: '\u5b89\u88c5\u524d\u914d\u7f6e Git \u955c\u50cf',
  installOpenclaw: '\u5b89\u88c5/\u5347\u7ea7 OpenClaw',
  initConfig: '\u521d\u59cb\u5316\u914d\u7f6e\u6587\u4ef6',
  installGateway: '\u5b89\u88c5\u7f51\u5173',
  startGateway: '\u542f\u52a8\u7f51\u5173',
  stopGateway: '\u505c\u6b62\u7f51\u5173',
  restartGateway: '\u91cd\u542f\u7f51\u5173',
  normal: '\u6b63\u5e38',
  needAttention: '\u9700\u5173\u6ce8',
  missing: '\u672a\u5b89\u88c5',
  actionFailed: '\u6267\u884c\u5931\u8d25',
  loadingMirror: '\u6b63\u5728\u914d\u7f6e Git \u955c\u50cf...',
  loadingInstall: '\u6b63\u5728\u5b89\u88c5\u6216\u5347\u7ea7 OpenClaw...',
  loadingInit: '\u6b63\u5728\u521d\u59cb\u5316\u914d\u7f6e\u6587\u4ef6...',
  loadingInstallGateway: '\u6b63\u5728\u5b89\u88c5\u7f51\u5173\u670d\u52a1...',
  loadingStartGateway: '\u6b63\u5728\u542f\u52a8\u7f51\u5173...',
  loadingStopGateway: '\u6b63\u5728\u505c\u6b62\u7f51\u5173...',
  loadingRestartGateway: '\u6b63\u5728\u91cd\u542f\u7f51\u5173...',
} as const;

function renderDependencyTag(status: InstallDependencyStatus) {
  if (!status.installed) {
    return <Tag color="red">{TEXT.missing}</Tag>;
  }

  if (status.needUpdate) {
    return <Tag color="orange">{TEXT.needAttention}</Tag>;
  }

  return <Tag color="green">{TEXT.normal}</Tag>;
}

function formatGatewayDetail(detail?: string): string {
  const normalized = detail?.trim().toLowerCase();
  if (!normalized) {
    return '';
  }

  if (normalized === 'registered' || normalized === 'loaded') {
    return '\u5df2\u6ce8\u518c';
  }

  if (normalized === 'missing' || normalized === 'not loaded') {
    return '\u672a\u6ce8\u518c';
  }

  return detail ?? '';
}

export function InstallPage() {
  const client = useAdminClient();
  const { message } = App.useApp();
  const query = useAsyncData(() => client.getInstallState());
  const [useGitMirror, setUseGitMirror] = useState(false);
  const [lastResult, setLastResult] = useState<InstallActionResult | null>(null);

  useEffect(() => {
    if (!query.data?.cache?.refreshing) {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      void query.reload().catch(() => undefined);
    }, 1500);

    return () => window.clearTimeout(timer);
  }, [query, query.data?.cache?.refreshing]);

  const reload = async () => {
    const next = await client.refreshInstallState();
    query.setData(next);
    if (lastResult) {
      setLastResult((previous) => (previous ? { ...previous, state: next } : previous));
    }
  };

  const runAction = async (
    loadingText: string,
    action: () => Promise<InstallActionResult>,
  ) => {
    const hide = message.loading(loadingText, 0);
    try {
      const result = await action();
      setLastResult(result);
      await reload();
      message.success(result.message);
    } catch (error) {
      message.error(error instanceof Error ? error.message : TEXT.actionFailed);
    } finally {
      hide();
    }
  };

  const state = query.data;

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <div>
        <Typography.Title level={2} style={{ marginBottom: 4 }}>
          {TEXT.title}
        </Typography.Title>
        <Typography.Text type="secondary">{TEXT.desc}</Typography.Text>
      </div>

      <Alert type="info" showIcon message={TEXT.hostSide} description={TEXT.hostSideDesc} />

      {query.error ? <Alert type="error" showIcon message={query.error} /> : null}
      <StatusCacheInfo cache={query.data?.cache} staleLabel="当前先显示缓存环境状态，后台会自动同步真实结果" />

      {state ? (
        <>
          <Card
            title={TEXT.stateCard}
            extra={(
              <Button onClick={() => void reload()} loading={query.loading}>
                {TEXT.refresh}
              </Button>
            )}
          >
            <Descriptions column={2} size="small">
              <Descriptions.Item label={TEXT.platform}>{state.platform}</Descriptions.Item>
              <Descriptions.Item label={TEXT.arch}>{state.arch}</Descriptions.Item>
              <Descriptions.Item label={TEXT.configPath}>{state.configPath}</Descriptions.Item>
              <Descriptions.Item label={TEXT.configFile}>
                {state.configExists ? TEXT.configExists : TEXT.configMissing}
              </Descriptions.Item>
              <Descriptions.Item label={TEXT.node}>
                {renderDependencyTag(state.node)} {state.node.version || state.node.detail || ''}
              </Descriptions.Item>
              <Descriptions.Item label={TEXT.npm}>
                {renderDependencyTag(state.npm)} {state.npm.version || state.npm.detail || ''}
              </Descriptions.Item>
              <Descriptions.Item label={TEXT.git}>
                {renderDependencyTag(state.git)} {state.git.version || state.git.detail || ''}
              </Descriptions.Item>
              <Descriptions.Item label={TEXT.openclaw}>
                {renderDependencyTag(state.openclaw)} {state.openclaw.version || state.openclaw.detail || ''}
              </Descriptions.Item>
              <Descriptions.Item label={TEXT.gateway}>
                <Tag color={state.gateway.running ? 'green' : state.gateway.installed ? 'orange' : 'default'}>
                  {state.gateway.running ? TEXT.running : state.gateway.installed ? TEXT.installedIdle : TEXT.notInstalled}
                </Tag>
                {state.gateway.runtimeVersion ? ` ${state.gateway.runtimeVersion}` : ''}
                {!state.gateway.running && state.gateway.detail ? (
                  <Typography.Text type="secondary" style={{ marginInlineStart: 8 }}>
                    {formatGatewayDetail(state.gateway.detail)}
                  </Typography.Text>
                ) : null}
              </Descriptions.Item>
              <Descriptions.Item label={TEXT.gatewayPort}>
                {state.gateway.port || '-'}
              </Descriptions.Item>
            </Descriptions>
          </Card>

          <Card title={TEXT.quickActions}>
            <Alert
              type="warning"
              showIcon
              message="未经测试，暂不开放"
              description="快捷操作功能正在开发中，请使用命令参考区域的命令手动执行相关操作。"
            />
          </Card>

          <Card title={TEXT.manualCommands}>
            <Space direction="vertical" size={12} style={{ width: '100%' }}>
              {state.manualCommands.map((command) => (
                <div key={command.id}>
                  <Typography.Text strong>{command.label}</Typography.Text>
                  <Typography.Paragraph copyable style={{ marginBottom: 4 }}>
                    {command.command}
                  </Typography.Paragraph>
                  <Typography.Text type="secondary">{command.description}</Typography.Text>
                </div>
              ))}
            </Space>
          </Card>
        </>
      ) : null}

      {lastResult ? (
        <Card title={TEXT.lastResult}>
          <Space direction="vertical" size={12} style={{ width: '100%' }}>
            <Typography.Text strong>{lastResult.message}</Typography.Text>
            {lastResult.stdout ? (
              <Typography.Paragraph
                style={{
                  whiteSpace: 'pre-wrap',
                  background: '#f8fafc',
                  borderRadius: 8,
                  padding: 12,
                  marginBottom: 0,
                }}
              >
                {lastResult.stdout}
              </Typography.Paragraph>
            ) : null}
            {lastResult.stderr ? (
              <Typography.Paragraph
                style={{
                  whiteSpace: 'pre-wrap',
                  background: '#fff7ed',
                  borderRadius: 8,
                  padding: 12,
                  marginBottom: 0,
                }}
              >
                {lastResult.stderr}
              </Typography.Paragraph>
            ) : null}
          </Space>
        </Card>
      ) : null}
    </Space>
  );
}

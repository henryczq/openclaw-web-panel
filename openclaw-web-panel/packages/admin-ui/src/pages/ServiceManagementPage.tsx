import { App, Alert, Button, Card, Descriptions, Popconfirm, Space, Tag, Typography } from 'antd';
import {
  GlobalOutlined,
  PlayCircleOutlined,
  ReloadOutlined,
  StopOutlined,
} from '@ant-design/icons';
import { useEffect, useRef, useState } from 'react';
import type { InstallActionResult, InstallGatewayStatus } from '@openclaw-web-panel/admin-contract';
import { useAdminClient } from '../app/AdminClientContext.js';
import { useAsyncData } from '../hooks/useAsyncData.js';
import { useIsMobile } from '../hooks/useIsMobile.js';

const TEXT = {
  title: '服务管理',
  desc: '查看当前 Web Panel 所在主机上的 OpenClaw 与 Gateway 状态，并支持启动、停止、重启和访问 Web 界面。',
  hostSide: '宿主机侧操作',
  hostSideDesc: '这里的控制会直接作用于当前 web panel 所在主机。如果 panel 运行在远程主机或 Docker 中，控制的也是对应宿主机上的 OpenClaw 服务。',
  refresh: '刷新状态',
  openclawVersion: 'OpenClaw 版本',
  gatewayStatus: 'Gateway 运行状态',
  running: '运行中',
  stopped: '已停止',
  notInstalled: '未安装',
  gatewayPort: 'Gateway 端口',
  gatewayDetail: '服务状态',
  basicInfo: '基础信息',
  platform: '平台',
  arch: '架构',
  configPath: '配置路径',
  gatewayConfigPath: 'Gateway 配置路径',
  accessUrl: '访问地址',
  serviceActions: '服务操作',
  openWeb: '打开 Web 界面',
  startService: '启动服务',
  stopService: '停止服务',
  restartService: '重启服务',
  missingOpenclaw: '未检测到 OpenClaw',
  missingOpenclawDesc: '请先在当前宿主机安装或升级 OpenClaw CLI，然后再使用这里的服务管理能力。',
  missingGateway: '未检测到 Gateway 服务',
  missingGatewayDesc: '请先在当前宿主机执行 `openclaw gateway install` 完成 Gateway 安装，再回到这里进行启动、停止和重启。',
  actionFailed: '执行失败',
  stopPending: '停止命令已执行，但 Gateway 仍显示运行中，请稍后自动刷新确认。',
  startPending: '启动命令已执行，正在等待 Gateway 就绪。',
  restartPending: '重启命令已执行，正在等待 Gateway 恢复。',
  loadingStart: '正在启动服务...',
  loadingStop: '正在停止服务...',
  loadingRestart: '正在重启服务...',
  lastResult: '最近一次执行结果',
} as const;

function formatGatewayDetail(detail?: string): string {
  const normalized = detail?.trim().toLowerCase();
  if (!normalized) {
    return '-';
  }

  if (normalized === 'registered' || normalized === 'loaded') {
    return '已注册';
  }

  if (normalized === 'missing' || normalized === 'not loaded') {
    return '未注册';
  }

  return detail ?? '-';
}

function formatGatewayUrl(port?: number): string {
  if (typeof window === 'undefined') {
    return `http://127.0.0.1:${port || 18789}/`;
  }

  const rawHost = window.location.hostname && window.location.hostname !== '0.0.0.0'
    ? window.location.hostname
    : '127.0.0.1';
  const host = rawHost.includes(':') && !rawHost.startsWith('[') ? `[${rawHost}]` : rawHost;
  return `http://${host}:${port || 18789}/`;
}

function renderGatewayTag(gateway: InstallGatewayStatus) {
  if (gateway.running) {
    return <Tag color="green">{TEXT.running}</Tag>;
  }

  if (gateway.installed) {
    return <Tag color="orange">{TEXT.stopped}</Tag>;
  }

  return <Tag>{TEXT.notInstalled}</Tag>;
}

export function ServiceManagementPage() {
  const client = useAdminClient();
  const isMobile = useIsMobile();
  const { message } = App.useApp();
  const query = useAsyncData(() => client.getInstallState());
  const [runningAction, setRunningAction] = useState<'' | 'start' | 'stop' | 'restart'>('');
  const [lastResult, setLastResult] = useState<InstallActionResult | null>(null);
  const refreshTimersRef = useRef<number[]>([]);

  useEffect(() => () => {
    refreshTimersRef.current.forEach((timer) => window.clearTimeout(timer));
    refreshTimersRef.current = [];
  }, []);

  const state = query.data;
  const gatewayPort = state?.gateway.port || 18789;
  const gatewayUrl = formatGatewayUrl(gatewayPort);
  const canManageGateway = Boolean(state?.openclaw.installed && state?.gateway.installed);

  const scheduleReloads = (delayMsList: number[]) => {
    delayMsList.forEach((delayMs) => {
      const timer = window.setTimeout(() => {
        refreshTimersRef.current = refreshTimersRef.current.filter((current) => current !== timer);
        void query.reload().catch(() => undefined);
      }, delayMs);
      refreshTimersRef.current.push(timer);
    });
  };

  const runGatewayAction = async (
    action: 'start' | 'stop' | 'restart',
    loadingText: string,
  ) => {
    setRunningAction(action);
    const hide = message.loading(loadingText, 0);

    try {
      const result = await client.runInstallGatewayAction(action);
      setLastResult(result);
      query.setData(result.state);
      if (action === 'stop' && result.state.gateway.running) {
        message.warning(TEXT.stopPending);
      } else if (action === 'start' && !result.state.gateway.running) {
        message.warning(TEXT.startPending);
      } else if (action === 'restart' && !result.state.gateway.running) {
        message.warning(TEXT.restartPending);
      } else {
        message.success(result.message);
      }
      scheduleReloads(action === 'stop' ? [2500, 5000] : [1500, 3500]);
    } catch (error) {
      message.error(error instanceof Error ? error.message : TEXT.actionFailed);
    } finally {
      hide();
      setRunningAction('');
    }
  };

  const openGatewayPage = () => {
    window.open(gatewayUrl, '_blank', 'noopener,noreferrer');
  };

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

      {!query.loading && state && !state.openclaw.installed ? (
        <Alert
          type="warning"
          showIcon
          message={TEXT.missingOpenclaw}
          description={TEXT.missingOpenclawDesc}
        />
      ) : null}

      {!query.loading && state?.openclaw.installed && !state.gateway.installed ? (
        <Alert
          type="warning"
          showIcon
          message={TEXT.missingGateway}
          description={TEXT.missingGatewayDesc}
        />
      ) : null}

      <Card
        title={TEXT.gatewayStatus}
        extra={(
          <Button
            size={isMobile ? 'small' : 'middle'}
            icon={<ReloadOutlined />}
            onClick={() => void query.reload()}
            loading={query.loading}
          >
            {TEXT.refresh}
          </Button>
        )}
        loading={query.loading && !state}
      >
        {state ? (
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            <div
              style={{
                display: 'grid',
                gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))',
                gap: 16,
              }}
            >
              <Card size="small">
                <Typography.Text type="secondary">{TEXT.openclawVersion}</Typography.Text>
                <Typography.Title level={3} style={{ marginTop: 8, marginBottom: 0 }}>
                  {state.openclaw.version || TEXT.notInstalled}
                </Typography.Title>
              </Card>

              <Card size="small">
                <Typography.Text type="secondary">{TEXT.gatewayStatus}</Typography.Text>
                <div style={{ marginTop: 8 }}>
                  {renderGatewayTag(state.gateway)}
                  {state.gateway.runtimeVersion ? (
                    <Typography.Text style={{ marginInlineStart: 8 }}>
                      {state.gateway.runtimeVersion}
                    </Typography.Text>
                  ) : null}
                </div>
              </Card>
            </div>

            <Card size="small" title={TEXT.basicInfo}>
              <Descriptions column={isMobile ? 1 : 2} size="small">
                <Descriptions.Item label={TEXT.platform}>{state.platform}</Descriptions.Item>
                <Descriptions.Item label={TEXT.arch}>{state.arch}</Descriptions.Item>
                <Descriptions.Item label={TEXT.configPath}>{state.configPath}</Descriptions.Item>
                <Descriptions.Item label={TEXT.gatewayConfigPath}>{state.gateway.configPath || '-'}</Descriptions.Item>
                <Descriptions.Item label={TEXT.gatewayPort}>{gatewayPort}</Descriptions.Item>
                <Descriptions.Item label={TEXT.gatewayDetail}>{formatGatewayDetail(state.gateway.detail)}</Descriptions.Item>
                <Descriptions.Item label={TEXT.accessUrl}>{gatewayUrl}</Descriptions.Item>
              </Descriptions>
            </Card>
          </Space>
        ) : null}
      </Card>

      <Card title={TEXT.serviceActions}>
        <Space size={isMobile ? 'small' : 'middle'} wrap>
          <Button
            type="primary"
            icon={<GlobalOutlined />}
            onClick={openGatewayPage}
            disabled={!state?.gateway.running}
          >
            {TEXT.openWeb}
          </Button>
          <Button
            icon={<PlayCircleOutlined />}
            onClick={() => void runGatewayAction('start', TEXT.loadingStart)}
            loading={runningAction === 'start'}
            disabled={!canManageGateway || Boolean(state?.gateway.running)}
          >
            {TEXT.startService}
          </Button>
          <Button
            danger
            icon={<StopOutlined />}
            onClick={() => void runGatewayAction('stop', TEXT.loadingStop)}
            loading={runningAction === 'stop'}
            disabled={!canManageGateway || !state?.gateway.running}
          >
            {TEXT.stopService}
          </Button>
          <Popconfirm
            title="确认重启 Gateway？"
            description="这会中断当前 Gateway 连接，并按统一重启策略执行。若直接 restart 失败，会自动尝试 stop + start。"
            onConfirm={() => void runGatewayAction('restart', TEXT.loadingRestart)}
            disabled={!canManageGateway || !state?.gateway.running}
          >
            <Button
              icon={<ReloadOutlined />}
              loading={runningAction === 'restart'}
              disabled={!canManageGateway || !state?.gateway.running}
            >
              {TEXT.restartService}
            </Button>
          </Popconfirm>
        </Space>
      </Card>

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

import {
  App,
  Alert,
  Button,
  Card,
  Input,
  Popconfirm,
  Space,
  Statistic,
  Table,
  Tag,
  Tabs,
  Tooltip,
  Typography,
  type TableColumnsType,
} from 'antd';
import { useEffect, useMemo, useState } from 'react';
import type {
  ChannelPluginSettingsTarget,
  PluginRecord,
} from '@openclaw-web-panel/admin-contract';
import { useAdminClient } from '../app/AdminClientContext.js';
import { StatusCacheInfo } from '../components/status-cache/StatusCacheInfo.js';
import { useAsyncData } from '../hooks/useAsyncData.js';
import { useIsMobile } from '../hooks/useIsMobile.js';
import { ChannelPluginsPage } from './ChannelPluginsPage.js';
import { BuiltinPluginDocModal } from './plugins/BuiltinPluginDocModal.js';
import { parseBuiltinPluginDocs } from './plugins/builtin-plugin-docs.js';

const TEXT = {
  title: '插件管理',
  desc: '优先调用 OpenClaw 自带的插件命令；当 CLI 不可用时，页面会回退到配置文件和插件目录扫描模式。',
  fallback: '当前处于回退读取模式',
  diagnostics: '插件诊断信息',
  total: '插件总数',
  loaded: '已加载',
  disabled: '已禁用',
  configuredOnly: '仅配置',
  uninstalled: '未安装',
  installCard: '安装插件',
  refresh: '刷新',
  install: '安装',
  plugin: '插件',
  version: '版本',
  installSource: '安装来源',
  installPath: '安装路径',
  actions: '操作',
  enable: '启用',
  disable: '禁用',
  uninstall: '卸载',
  removeConfigOnly: '仅删配置',
  systemPluginsDir: '系统插件目录',
  customPluginsDirs: '第三方插件目录',
  summaryTitle: '插件统计',
  currentFilter: '当前筛选',
  installPlaceholder: '例如: @scope/plugin 或本地路径',
  actionFailed: '操作失败',
  enabling: '正在启用插件...',
  disabling: '正在禁用插件...',
  uninstalling: '正在卸载插件...',
  removeConfig: '正在移除配置...',
  installing: '正在安装插件...',
  confirmUninstallInstalled: '确认卸载插件？',
  confirmUninstallConfigured: '确认移除插件配置？',
  confirmUninstallInstalledDesc: '会尝试删除插件配置和安装文件。',
  confirmUninstallConfiguredDesc: '会清理当前插件配置记录。',
  confirmRemoveConfig: '仅移除配置，保留文件？',
  confirmRemoveConfigDesc: '适合后续手动恢复或重新导入。',
  tagLoaded: '已加载',
  tagDisabled: '已禁用',
  tagError: '异常',
  tagConfigured: '仅配置',
  tagUninstalled: '未安装',
  builtinUninstallTooltip: '内置插件随 OpenClaw 一起发布，不能直接卸载；如需避免冲突，请禁用它。',
  builtinDocLabel: '查看详细说明',
} as const;

function looksLikePath(value: string): boolean {
  return /^[A-Za-z]:[\\/]/.test(value)
    || value.startsWith('\\\\')
    || value.startsWith('/')
    || value.startsWith('./')
    || value.startsWith('../')
    || value.startsWith('file:')
    || value.includes('\\');
}

function compactPath(value: string): string {
  const trimmed = String(value || '').trim();
  if (!trimmed) {
    return '-';
  }

  if (!looksLikePath(trimmed)) {
    return trimmed;
  }

  const separator = trimmed.includes('\\') ? '\\' : '/';
  const parts = trimmed.split(/[\\/]+/).filter(Boolean);
  if (parts.length <= 2) {
    return parts.join(separator) || trimmed;
  }

  return parts.slice(-2).join(separator);
}

function getFilterLabel(filter: 'all' | 'loaded' | 'disabled' | 'configured' | 'uninstalled'): string {
  const labels: Record<typeof filter, string> = {
    all: '全部',
    loaded: '已加载',
    disabled: '已禁用',
    configured: '仅配置',
    uninstalled: '未安装',
  };
  return labels[filter];
}

function renderCompactText(value?: string, secondary = false) {
  const fullValue = String(value || '').trim();
  if (!fullValue) {
    return '-';
  }

  const compactValue = compactPath(fullValue);
  const content = (
    <Typography.Text type={secondary ? 'secondary' : undefined} style={secondary ? { fontSize: 12 } : undefined}>
      {compactValue}
    </Typography.Text>
  );

  if (compactValue === fullValue) {
    return content;
  }

  return <Tooltip title={fullValue}>{content}</Tooltip>;
}

function formatWarningItem(value: unknown): string[] {
  if (Array.isArray(value)) {
    return value.flatMap((item) => formatWarningItem(item));
  }

  if (typeof value === 'string') {
    const trimmed = value.trim();
    return trimmed ? [trimmed] : [];
  }

  if (!value || typeof value !== 'object') {
    const text = String(value || '').trim();
    return text ? [text] : [];
  }

  const record = value as Record<string, unknown>;
  const message = typeof record.message === 'string'
    ? record.message.trim()
    : typeof record.summary === 'string'
      ? record.summary.trim()
      : typeof record.detail === 'string'
        ? record.detail.trim()
        : '';
  const level = typeof record.level === 'string' ? record.level.trim() : '';

  if (message) {
    return [`${level ? `[${level}] ` : ''}${message}`];
  }

  try {
    return [JSON.stringify(record, null, 2)];
  } catch {
    const text = String(value).trim();
    return text ? [text] : [];
  }
}

function normalizeWarnings(warnings: unknown[] | undefined): string[] {
  return Array.isArray(warnings)
    ? warnings.flatMap((item) => formatWarningItem(item))
    : [];
}

function renderStatusTag(record: PluginRecord) {
  const tagMap: Record<PluginRecord['status'], { color: string; text: string }> = {
    loaded: { color: 'green', text: TEXT.tagLoaded },
    disabled: { color: 'orange', text: TEXT.tagDisabled },
    error: { color: 'red', text: TEXT.tagError },
    configured: { color: 'blue', text: TEXT.tagConfigured },
    uninstalled: { color: 'default', text: TEXT.tagUninstalled },
  };

  const tag = tagMap[record.status];
  return <Tag color={tag.color}>{tag.text}</Tag>;
}

function isBundledPlugin(record: PluginRecord): boolean {
  return record.origin === 'bundled';
}

function getOriginTag(record: PluginRecord): { color: string; text: string } {
  if (record.pluginId === 'openclaw-lark') {
    return { color: 'blue', text: '官方' };
  }

  switch (record.origin) {
    case 'bundled':
      return { color: 'gold', text: '内置' };
    case 'global':
      return { color: 'geekblue', text: '全局' };
    case 'filesystem':
      return { color: 'purple', text: '本地' };
    case 'config':
      return { color: 'default', text: '仅配置' };
    default:
      return { color: 'default', text: '未知来源' };
  }
}

function getPluginHint(record: PluginRecord, summary?: string): string {
  if (record.pluginId === 'openclaw-lark') {
    return '保留这个官方飞书插件。';
  }

  if (summary) {
    return summary;
  }

  if (isBundledPlugin(record)) {
    return '这是 OpenClaw 内置插件，不能直接卸载；如需避免冲突，请禁用它。';
  }

  return `插件 ID: ${record.pluginId}`;
}

export function PluginsPage({
  activeTabKey,
  onTabChange,
  onOpenChannelSettings,
}: {
  activeTabKey?: string;
  onTabChange?: (tabKey: string) => void;
  onOpenChannelSettings?: (target: ChannelPluginSettingsTarget) => void;
}) {
  const client = useAdminClient();
  const isMobile = useIsMobile();
  const { message } = App.useApp();
  const query = useAsyncData(() => client.getPluginState());
  const manualQuery = useAsyncData(() => client.getManualDocument());
  const [pluginName, setPluginName] = useState('');
  const [activeFilter, setActiveFilter] = useState<'all' | 'loaded' | 'disabled' | 'configured' | 'uninstalled'>('all');
  const [activeDocPlugin, setActiveDocPlugin] = useState<PluginRecord | null>(null);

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
    query.setData(await client.refreshPluginState());
  };

  const runAction = async (
    loadingText: string,
    action: () => Promise<{ message: string }>,
  ) => {
    const hide = message.loading(loadingText, 0);
    try {
      const result = await action();
      await reload();
      message.success(result.message);
    } catch (error) {
      message.error(error instanceof Error ? error.message : TEXT.actionFailed);
    } finally {
      hide();
    }
  };

  const filteredPlugins = useMemo(() => {
    const plugins = query.data?.plugins || [];
    if (activeFilter === 'all') {
      return plugins;
    }
    return plugins.filter((plugin) => plugin.status === activeFilter);
  }, [query.data?.plugins, activeFilter]);

  const builtinPluginDocs = useMemo(() => parseBuiltinPluginDocs(manualQuery.data), [manualQuery.data]);

  const columns = useMemo<TableColumnsType<PluginRecord>>(() => [
    {
      title: TEXT.plugin,
      key: 'plugin',
      render: (_value: unknown, record: PluginRecord) => {
        const doc = builtinPluginDocs.get(record.pluginId);

        return (
          <Space direction="vertical" size={2}>
            <Space>
              <Typography.Text strong>{record.name}</Typography.Text>
              <Tag>{record.pluginId}</Tag>
              <Tag color={getOriginTag(record).color}>{getOriginTag(record).text}</Tag>
              {renderStatusTag(record)}
            </Space>
            {record.description ? (
              <Typography.Text type="secondary">{record.description}</Typography.Text>
            ) : null}
            <Space size={8} wrap>
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {getPluginHint(record, doc?.summary)}
              </Typography.Text>
              {doc ? (
                <Button
                  type="link"
                  size="small"
                  style={{ padding: 0, height: 'auto' }}
                  onClick={() => setActiveDocPlugin(record)}
                >
                  {TEXT.builtinDocLabel}
                </Button>
              ) : null}
            </Space>
          </Space>
        );
      },
    },
    {
      title: TEXT.version,
      dataIndex: 'version',
      key: 'version',
      render: (value: unknown) => value || '-',
      width: 120,
    },
    {
      title: TEXT.installSource,
      key: 'source',
      render: (_value: unknown, record: PluginRecord) => renderCompactText(record.installSpec || record.source),
    },
    {
      title: TEXT.installPath,
      key: 'installPath',
      render: (_value: unknown, record: PluginRecord) => renderCompactText(record.installPath, true),
    },
    {
      title: TEXT.actions,
      key: 'actions',
      render: (_value: unknown, record: PluginRecord) => {
        const bundled = isBundledPlugin(record);

        return (
          <Space wrap>
            {record.enabled ? (
              <Button
                onClick={() => {
                  void runAction(TEXT.disabling, () => client.disablePlugin(record.pluginId));
                }}
              >
                {TEXT.disable}
              </Button>
            ) : (
              <Button
                type="primary"
                ghost
                onClick={() => {
                  void runAction(TEXT.enabling, () => client.enablePlugin(record.pluginId));
                }}
              >
                {TEXT.enable}
              </Button>
            )}
            {bundled ? (
              <Tooltip title={TEXT.builtinUninstallTooltip}>
                <Button danger disabled>{TEXT.uninstall}</Button>
              </Tooltip>
            ) : (
              <Popconfirm
                title={record.installed ? TEXT.confirmUninstallInstalled : TEXT.confirmUninstallConfigured}
                description={record.installed ? TEXT.confirmUninstallInstalledDesc : TEXT.confirmUninstallConfiguredDesc}
                onConfirm={() => runAction(TEXT.uninstalling, () => client.uninstallPlugin(record.pluginId))}
              >
                <Button danger>{TEXT.uninstall}</Button>
              </Popconfirm>
            )}
            {record.installed && !bundled ? (
              <Popconfirm
                title={TEXT.confirmRemoveConfig}
                description={TEXT.confirmRemoveConfigDesc}
                onConfirm={() => runAction(TEXT.removeConfig, () => client.uninstallPlugin(record.pluginId, true))}
              >
                <Button>{TEXT.removeConfigOnly}</Button>
              </Popconfirm>
            ) : null}
          </Space>
        );
      },
    },
  ], [builtinPluginDocs, client]);

  const pluginWarnings = normalizeWarnings(query.data?.warnings as unknown[] | undefined);

  const generalPluginsContent = (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      {query.error ? <Alert type="error" showIcon message={query.error} /> : null}
      <StatusCacheInfo cache={query.data?.cache} staleLabel="当前优先显示缓存的插件列表，后台会自动同步真实结果。" />
      {pluginWarnings.length ? (
        <Alert
          type={query.data?.sourceMode === 'fallback' ? 'warning' : 'info'}
          showIcon
          message={query.data?.sourceMode === 'fallback' ? TEXT.fallback : TEXT.diagnostics}
          description={(
            <Space direction="vertical" size={8} style={{ width: '100%' }}>
              {pluginWarnings.map((warning) => (
                <Typography.Paragraph key={warning} style={{ marginBottom: 0, whiteSpace: 'pre-wrap' }}>
                  {warning}
                </Typography.Paragraph>
              ))}
            </Space>
          )}
        />
      ) : null}

      <Card title={TEXT.summaryTitle}>
        <Space wrap size={12} style={{ display: 'flex' }}>
          {[
            { key: 'all', title: TEXT.total, value: query.data?.stats.total || 0, color: '#1890ff' },
            { key: 'loaded', title: TEXT.loaded, value: query.data?.stats.loaded || 0, color: '#52c41a' },
            { key: 'disabled', title: TEXT.disabled, value: query.data?.stats.disabled || 0, color: '#faad14' },
            { key: 'configured', title: TEXT.configuredOnly, value: query.data?.stats.configuredOnly || 0, color: '#722ed1' },
            { key: 'uninstalled', title: TEXT.uninstalled, value: query.data?.stats.uninstalled || 0, color: '#999' },
          ].map((stat) => (
            <Card
              key={stat.key}
              size="small"
              hoverable
              onClick={() => setActiveFilter(stat.key as typeof activeFilter)}
              style={{
                width: isMobile ? 'calc(50% - 6px)' : 120,
                minWidth: isMobile ? 0 : 120,
                cursor: 'pointer',
                borderColor: activeFilter === stat.key ? '#1677ff' : undefined,
                background: activeFilter === stat.key ? '#f0f5ff' : undefined,
              }}
              bodyStyle={{ padding: '12px 14px' }}
            >
              <Statistic title={stat.title} value={stat.value} valueStyle={{ color: stat.color }} />
            </Card>
          ))}
        </Space>
        <Typography.Text type="secondary" style={{ display: 'block', marginTop: 12 }}>
          {TEXT.currentFilter}: {getFilterLabel(activeFilter)}
        </Typography.Text>
      </Card>

      <Card
        title={TEXT.installCard}
        extra={(
          <Button size={isMobile ? 'small' : 'middle'} onClick={() => void reload()} loading={query.loading}>
            {TEXT.refresh}
          </Button>
        )}
      >
        <Space.Compact style={{ width: '100%' }}>
          <Input
            value={pluginName}
            placeholder={TEXT.installPlaceholder}
            onChange={(event) => {
              setPluginName(event.target.value);
            }}
          />
          <Button
            type="primary"
            onClick={() => {
              void runAction(TEXT.installing, async () => {
                const result = await client.installPlugin(pluginName);
                setPluginName('');
                return result;
              });
            }}
            disabled={!pluginName.trim()}
          >
            {TEXT.install}
          </Button>
        </Space.Compact>
        <div style={{ marginTop: 12 }}>
          <Typography.Text type="secondary" style={{ display: 'block' }}>
            {TEXT.systemPluginsDir}: {query.data?.pluginsDir || '-'}
          </Typography.Text>
          {query.data?.customPluginsDirs && query.data.customPluginsDirs.length > 0 ? (
            <Typography.Text type="secondary" style={{ display: 'block', marginTop: 4 }}>
              {TEXT.customPluginsDirs}: {query.data.customPluginsDirs.join(', ')}
            </Typography.Text>
          ) : null}
        </div>
      </Card>

      <Card>
        {isMobile ? (
          <Space direction="vertical" size={12} style={{ width: '100%' }}>
            {filteredPlugins.map((record) => {
              const doc = builtinPluginDocs.get(record.pluginId);
              const bundled = isBundledPlugin(record);

              return (
                <Card
                  key={record.pluginId}
                  size="small"
                  title={(
                    <Space wrap size={6}>
                      <Typography.Text strong>{record.name}</Typography.Text>
                      <Tag>{record.pluginId}</Tag>
                      <Tag color={getOriginTag(record).color}>{getOriginTag(record).text}</Tag>
                      {renderStatusTag(record)}
                    </Space>
                  )}
                >
                  <Space direction="vertical" size={10} style={{ width: '100%' }}>
                    {record.description ? <Typography.Text type="secondary">{record.description}</Typography.Text> : null}
                    <Typography.Text>{TEXT.version}: {String(record.version || '-')}</Typography.Text>
                    <Typography.Text>{TEXT.installSource}: {record.installSpec || record.source || '-'}</Typography.Text>
                    <Typography.Text>{TEXT.installPath}: {record.installPath || '-'}</Typography.Text>
                    <Typography.Text type="secondary">{getPluginHint(record, doc?.summary)}</Typography.Text>
                    {doc ? (
                      <Button size="small" type="link" style={{ padding: 0, alignSelf: 'flex-start' }} onClick={() => setActiveDocPlugin(record)}>
                        {TEXT.builtinDocLabel}
                      </Button>
                    ) : null}
                    <Space wrap>
                      {record.enabled ? (
                        <Button
                          size="small"
                          onClick={() => {
                            void runAction(TEXT.disabling, () => client.disablePlugin(record.pluginId));
                          }}
                        >
                          {TEXT.disable}
                        </Button>
                      ) : (
                        <Button
                          size="small"
                          type="primary"
                          ghost
                          onClick={() => {
                            void runAction(TEXT.enabling, () => client.enablePlugin(record.pluginId));
                          }}
                        >
                          {TEXT.enable}
                        </Button>
                      )}
                      {bundled ? (
                        <Tooltip title={TEXT.builtinUninstallTooltip}>
                          <Button size="small" danger disabled>{TEXT.uninstall}</Button>
                        </Tooltip>
                      ) : (
                        <Popconfirm
                          title={record.installed ? TEXT.confirmUninstallInstalled : TEXT.confirmUninstallConfigured}
                          description={record.installed ? TEXT.confirmUninstallInstalledDesc : TEXT.confirmUninstallConfiguredDesc}
                          onConfirm={() => runAction(TEXT.uninstalling, () => client.uninstallPlugin(record.pluginId))}
                        >
                          <Button size="small" danger>{TEXT.uninstall}</Button>
                        </Popconfirm>
                      )}
                    </Space>
                  </Space>
                </Card>
              );
            })}
          </Space>
        ) : (
          <Table
            rowKey="pluginId"
            loading={query.loading}
            dataSource={filteredPlugins}
            columns={columns}
            pagination={false}
          />
        )}
      </Card>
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
        activeKey={activeTabKey}
        onChange={onTabChange}
        items={[
          {
            key: 'channel',
            label: '渠道插件',
            children: <ChannelPluginsPage onOpenSettings={onOpenChannelSettings} />,
          },
          {
            key: 'general',
            label: '已安装插件',
            children: generalPluginsContent,
          },
        ]}
      />

      <BuiltinPluginDocModal
        open={Boolean(activeDocPlugin)}
        title={activeDocPlugin ? `${activeDocPlugin.name} 说明` : '插件说明'}
        markdown={activeDocPlugin ? builtinPluginDocs.get(activeDocPlugin.pluginId)?.markdown : undefined}
        error={manualQuery.error}
        onClose={() => setActiveDocPlugin(null)}
      />
    </Space>
  );
}

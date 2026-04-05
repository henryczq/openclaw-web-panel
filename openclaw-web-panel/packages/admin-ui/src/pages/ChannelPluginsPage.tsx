import {
  Alert,
  App,
  Button,
  Card,
  Descriptions,
  Popconfirm,
  Space,
  Statistic,
  Table,
  Tag,
  Typography,
  type TableColumnsType,
} from 'antd';
import type {
  ChannelPluginActionResult,
  ChannelPluginActionStreamEvent,
  ChannelPluginSettingsTarget,
  ChannelPluginState,
  ChannelPluginUpdateResult,
} from '@openclaw-web-panel/admin-contract';
import { useEffect, useMemo, useRef, useState } from 'react';
import { useAdminClient } from '../app/AdminClientContext.js';
import { StatusCacheInfo } from '../components/status-cache/StatusCacheInfo.js';
import { useAsyncData } from '../hooks/useAsyncData.js';
import { useIsMobile } from '../hooks/useIsMobile.js';

const TEXT = {
  title: '渠道插件',
  desc: '统一管理各渠道插件的安装、启用、版本检查和配置入口。',
  configInChannels: '账号、凭证和路由规则请在“渠道设置”里维护；这里主要负责插件安装状态、版本检查和基础操作。',
  summaryTitle: '插件统计',
  statTotal: '全部',
  statEnabled: '已安装且启用',
  statInstalledDisabled: '已安装未启用',
  statNotInstalled: '未安装',
  currentFilter: '当前筛选',
  index: '序号',
  name: '名称',
  packageName: '插件包名',
  installStatus: '安装状态 / 版本',
  isEnterprise: '是否企业',
  installUrl: '安装地址',
  codeLabel: '代码',
  adminLabel: '后台',
  noAdminUrl: '暂无官方后台配置地址',
  actions: '操作',
  install: '安装',
  uninstall: '卸载',
  enable: '启用',
  disable: '禁用',
  checkUpdate: '检查更新',
  checkAllUpdates: '检查全部更新',
  update: '更新',
  configure: '前往配置',
  notAvailable: '暂未接入配置页',
  installing: '正在安装插件...',
  uninstalling: '正在卸载插件...',
  enabling: '正在启用插件...',
  disabling: '正在禁用插件...',
  checking: '正在检查更新...',
  checkingAll: '正在检查全部插件更新...',
  updating: '正在更新插件...',
  installed: '已安装',
  notInstalled: '未安装',
  configuredOnly: '仅配置',
  disabled: '已禁用',
  loaded: '已启用',
  error: '状态异常',
  enterprise: '企业',
  official: '通用',
  actionFailed: '操作失败',
  confirmUninstall: '确认卸载插件？',
  uninstallDesc: '会尝试删除插件安装记录与本地扩展文件。',
  versionUnknown: '版本未知',
  detailUnavailable: '-',
  latestVersion: '最新版本',
  alreadyLatest: '全部已经是最新版本',
  noInstalledPlugins: '当前没有已安装的渠道插件可检查更新。',
  updateAvailableCount: '发现 {count} 个可更新插件',
  latestActionLog: '最近一次操作日志',
  logPlugin: '插件',
  logAction: '操作',
  logTime: '时间',
  logProgress: '执行进度',
  logStdout: '标准输出',
  logStderr: '错误输出',
  logEmpty: '这次操作没有返回控制台输出。',
} as const;

const CLEANUP_TEXT = {
  action: '强制清理',
  loading: '正在强制清理插件...',
  confirm: '确认强制清理？',
  description: '用于清理卸载后残留问题：会删除本地插件文件，并尝试移除 openclaw.json 里该插件对应的渠道配置和 plugins 残留记录。',
} as const;

type PluginFilterType = 'all' | 'enabled' | 'installed-disabled' | 'not-installed';
type DisplayChannelPluginState = ChannelPluginState;
type ChannelPluginActionLog = {
  pluginId: string;
  pluginName: string;
  actionLabel: string;
  result: ChannelPluginActionResult;
  createdAt: string;
  statusMessages?: string[];
  isStreaming?: boolean;
};

function renderInstallStatus(
  record: DisplayChannelPluginState,
  updateResult?: ChannelPluginUpdateResult,
) {
  const tags = [];

  if (record.status.installed) {
    tags.push(<Tag color="green" key="installed">{TEXT.installed}</Tag>);
  } else if (record.status.state === 'configured') {
    tags.push(<Tag color="blue" key="configured">{TEXT.configuredOnly}</Tag>);
  } else {
    tags.push(<Tag color="default" key="not-installed">{TEXT.notInstalled}</Tag>);
  }

  if (record.status.state === 'loaded') {
    tags.push(<Tag color="success" key="loaded">{TEXT.loaded}</Tag>);
  } else if (record.status.state === 'disabled') {
    tags.push(<Tag color="orange" key="disabled">{TEXT.disabled}</Tag>);
  } else if (record.status.state === 'error') {
    tags.push(<Tag color="red" key="error">{TEXT.error}</Tag>);
  }

  if (updateResult?.hasUpdate) {
    tags.push(<Tag color="gold" key="need-update">可更新</Tag>);
  }

  return (
    <Space direction="vertical" size={4}>
      <Space wrap>{tags}</Space>
      <Typography.Text type="secondary" style={{ fontSize: 12 }}>
        当前版本：{record.status.version || (record.status.installed ? TEXT.versionUnknown : TEXT.detailUnavailable)}
      </Typography.Text>
      {updateResult?.latestVersion ? (
        <Typography.Text type={updateResult.hasUpdate ? 'warning' : 'secondary'} style={{ fontSize: 12 }}>
          {TEXT.latestVersion}：{updateResult.latestVersion}
        </Typography.Text>
      ) : null}
    </Space>
  );
}

function renderEnterpriseTag(isEnterprise: boolean) {
  return (
    <Tag color={isEnterprise ? 'purple' : 'blue'}>
      {isEnterprise ? TEXT.enterprise : TEXT.official}
    </Tag>
  );
}

function renderCommandOutput(title: string, content?: string) {
  if (!content?.trim()) {
    return null;
  }

  return (
    <div>
      <Typography.Text strong>{title}</Typography.Text>
      <pre
        style={{
          marginTop: 8,
          marginBottom: 0,
          padding: 12,
          background: '#f7f7f7',
          borderRadius: 8,
          border: '1px solid #f0f0f0',
          overflowX: 'auto',
          whiteSpace: 'pre-wrap',
          wordBreak: 'break-word',
          fontSize: 12,
          lineHeight: 1.5,
        }}
      >
        {content}
      </pre>
    </div>
  );
}

export function ChannelPluginsPage({
  onOpenSettings,
}: {
  onOpenSettings?: (target: ChannelPluginSettingsTarget) => void;
}) {
  const client = useAdminClient();
  const isMobile = useIsMobile();
  const { message } = App.useApp();
  const query = useAsyncData(() => client.getChannelPluginsState());
  const [filter, setFilter] = useState<PluginFilterType>('all');
  const [updateResults, setUpdateResults] = useState<Record<string, ChannelPluginUpdateResult>>({});
  const [checkingPluginIds, setCheckingPluginIds] = useState<Record<string, boolean>>({});
  const [updatingPluginIds, setUpdatingPluginIds] = useState<Record<string, boolean>>({});
  const [checkingAllUpdates, setCheckingAllUpdates] = useState(false);
  const [latestActionLog, setLatestActionLog] = useState<ChannelPluginActionLog | null>(null);
  const latestActionLogRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!query.data?.cache?.refreshing) {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      void query.reload().catch(() => undefined);
    }, 1500);

    return () => window.clearTimeout(timer);
  }, [query, query.data?.cache?.refreshing]);

  const plugins: DisplayChannelPluginState[] = useMemo(
    () => [...(query.data?.plugins || [])].sort((left, right) => (
      left.plugin.order - right.plugin.order
      || left.plugin.name.localeCompare(right.plugin.name)
    )),
    [query.data?.plugins],
  );

  useEffect(() => {
    if (!latestActionLog?.isStreaming) {
      return;
    }

    latestActionLogRef.current?.scrollIntoView({
      behavior: 'smooth',
      block: 'start',
    });
  }, [latestActionLog?.createdAt, latestActionLog?.isStreaming]);

  const stats = useMemo(() => {
    const total = plugins.length;
    const enabled = plugins.filter((plugin) => plugin.status.installed && plugin.enabled).length;
    const installedDisabled = plugins.filter((plugin) => plugin.status.installed && !plugin.enabled).length;
    const notInstalled = plugins.filter((plugin) => !plugin.status.installed).length;
    return { total, enabled, installedDisabled, notInstalled };
  }, [plugins]);

  const filteredPlugins = useMemo(() => (
    plugins.filter((plugin) => {
      switch (filter) {
        case 'enabled':
          return plugin.status.installed && plugin.enabled;
        case 'installed-disabled':
          return plugin.status.installed && !plugin.enabled;
        case 'not-installed':
          return !plugin.status.installed;
        default:
          return true;
      }
    })
  ), [filter, plugins]);

  const handleFilterClick = (nextFilter: PluginFilterType) => {
    setFilter((current) => (current === nextFilter ? 'all' : nextFilter));
  };

  const getFilterLabel = (currentFilter: PluginFilterType): string => {
    switch (currentFilter) {
      case 'enabled':
        return TEXT.statEnabled;
      case 'installed-disabled':
        return TEXT.statInstalledDisabled;
      case 'not-installed':
        return TEXT.statNotInstalled;
      default:
        return TEXT.statTotal;
    }
  };

  const reload = async () => {
    query.setData(await client.refreshChannelPluginsState());
  };

  const updateLatestActionLog = (
    pluginId: string,
    actionLabel: string,
    result: ChannelPluginActionResult,
  ) => {
    const plugin = plugins.find((item) => item.plugin.id === pluginId);
    setLatestActionLog({
      pluginId,
      pluginName: plugin?.plugin.name || pluginId,
      actionLabel,
      result,
      createdAt: new Date().toLocaleString(),
    });
  };

  const startStreamingActionLog = (pluginId: string, actionLabel: string) => {
    const plugin = plugins.find((item) => item.plugin.id === pluginId);
    setLatestActionLog({
      pluginId,
      pluginName: plugin?.plugin.name || pluginId,
      actionLabel,
      createdAt: new Date().toLocaleString(),
      isStreaming: true,
      statusMessages: ['开始执行更新...'],
      result: {
        success: false,
        message: '正在执行更新',
        stdout: '',
        stderr: '',
      },
    });
  };

  const appendStreamingActionLog = (
    pluginId: string,
    actionLabel: string,
    event: ChannelPluginActionStreamEvent,
  ) => {
    const plugin = plugins.find((item) => item.plugin.id === pluginId);
    setLatestActionLog((current) => {
      const base: ChannelPluginActionLog = current?.pluginId === pluginId
        ? current
        : {
          pluginId,
          pluginName: plugin?.plugin.name || pluginId,
          actionLabel,
          createdAt: new Date().toLocaleString(),
          isStreaming: true,
          statusMessages: [],
          result: {
            success: false,
            message: '正在执行更新',
            stdout: '',
            stderr: '',
          },
        };

      if (event.type === 'status') {
        return {
          ...base,
          isStreaming: true,
          statusMessages: [...(base.statusMessages || []), event.message],
        };
      }

      if (event.type === 'stdout') {
        return {
          ...base,
          isStreaming: true,
          result: {
            ...base.result,
            stdout: `${base.result.stdout || ''}${event.chunk}`,
          },
        };
      }

      if (event.type === 'stderr') {
        return {
          ...base,
          isStreaming: true,
          result: {
            ...base.result,
            stderr: `${base.result.stderr || ''}${event.chunk}`,
          },
        };
      }

      if (event.type === 'error') {
        return {
          ...base,
          isStreaming: false,
          statusMessages: [...(base.statusMessages || []), event.message],
          result: {
            ...base.result,
            success: false,
            message: event.message,
            stderr: `${base.result.stderr || ''}${base.result.stderr ? '\n' : ''}${event.message}`,
          },
        };
      }

      return {
        ...base,
        isStreaming: false,
        result: event.result,
      };
    });
  };

  const runAction = async (
    pluginId: string,
    actionLabel: string,
    loadingText: string,
    action: () => Promise<ChannelPluginActionResult>,
  ) => {
    const hide = message.loading(loadingText, 0);
    try {
      const result = await action();
      updateLatestActionLog(pluginId, actionLabel, result);
      await reload();
      if (result.success) {
        message.success(result.message);
      } else {
        message.error(result.message);
      }
    } catch (error) {
      message.error(error instanceof Error ? error.message : TEXT.actionFailed);
    } finally {
      hide();
    }
  };

  const handleCheckUpdate = async (pluginId: string, silent = false) => {
    const hide = silent ? null : message.loading(TEXT.checking, 0);
    setCheckingPluginIds((current) => ({ ...current, [pluginId]: true }));
    try {
      const result = await client.checkChannelPluginUpdate(pluginId);
      setUpdateResults((current) => ({ ...current, [pluginId]: result }));
      if (!silent) {
        if (result.hasUpdate) {
          message.warning(result.message);
        } else {
          message.success(result.message);
        }
      }
      return result;
    } catch (error) {
      if (!silent) {
        message.error(error instanceof Error ? error.message : TEXT.actionFailed);
      }
      return null;
    } finally {
      setCheckingPluginIds((current) => {
        const next = { ...current };
        delete next[pluginId];
        return next;
      });
      hide?.();
    }
  };

  const handleCheckAllUpdates = async () => {
    const installedPlugins = plugins.filter((plugin) => plugin.status.installed);
    if (installedPlugins.length === 0) {
      message.info(TEXT.noInstalledPlugins);
      return;
    }

    const hide = message.loading(TEXT.checkingAll, 0);
    setCheckingAllUpdates(true);
    try {
      let updateCount = 0;
      for (const plugin of installedPlugins) {
        const result = await handleCheckUpdate(plugin.plugin.id, true);
        if (result?.hasUpdate) {
          updateCount += 1;
        }
      }

      if (updateCount > 0) {
        message.warning(TEXT.updateAvailableCount.replace('{count}', String(updateCount)));
      } else {
        message.success(TEXT.alreadyLatest);
      }
    } finally {
      setCheckingAllUpdates(false);
      hide();
    }
  };

  const handleUpdatePlugin = async (pluginId: string) => {
    const hide = message.loading(TEXT.updating, 0);
    setUpdatingPluginIds((current) => ({ ...current, [pluginId]: true }));
    startStreamingActionLog(pluginId, TEXT.update);
    try {
      const result = await client.streamUpdateChannelPlugin(pluginId, (event) => {
        appendStreamingActionLog(pluginId, TEXT.update, event);
      });
      await reload();
      setUpdateResults((current) => {
        const next = { ...current };
        delete next[pluginId];
        return next;
      });
      if (result.success) {
        message.success(result.message);
      } else {
        message.error(result.message);
      }
    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : TEXT.actionFailed;
      appendStreamingActionLog(pluginId, TEXT.update, {
        type: 'error',
        message: errorMessage,
        timestamp: new Date().toISOString(),
      });
      message.error(errorMessage);
    } finally {
      setUpdatingPluginIds((current) => {
        const next = { ...current };
        delete next[pluginId];
        return next;
      });
      hide();
    }
  };

  const columns: TableColumnsType<DisplayChannelPluginState> = [
    {
      title: TEXT.index,
      key: 'index',
      width: 72,
      render: (_value: unknown, _record: DisplayChannelPluginState, index: number) => index + 1,
    },
    {
      title: TEXT.name,
      key: 'name',
      render: (_value: unknown, record: DisplayChannelPluginState) => {
        let nameColor: string | undefined;
        let nameWeight: number | undefined;

        if (!record.status.installed) {
          nameColor = '#999';
        } else if (record.enabled) {
          nameColor = '#52c41a';
          nameWeight = 600;
        } else {
          nameColor = '#faad14';
        }

        return (
          <Space direction="vertical" size={2}>
            <Space wrap>
              <Typography.Text strong style={{ color: nameColor, fontWeight: nameWeight }}>
                {record.plugin.name}
              </Typography.Text>
              {record.plugin.tags?.map((tag) => (
                <Tag key={tag}>{tag}</Tag>
              ))}
            </Space>
            {record.plugin.description ? (
              <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                {record.plugin.description}
              </Typography.Text>
            ) : null}
          </Space>
        );
      },
    },
    {
      title: TEXT.packageName,
      dataIndex: ['plugin', 'packageName'],
      key: 'packageName',
      render: (value: string) => (
        <Typography.Text code style={{ fontSize: 12 }}>
          {value}
        </Typography.Text>
      ),
    },
    {
      title: TEXT.installStatus,
      key: 'status',
      width: 240,
      render: (_value: unknown, record: DisplayChannelPluginState) => (
        renderInstallStatus(record, updateResults[record.plugin.id])
      ),
    },
    {
      title: TEXT.isEnterprise,
      key: 'isEnterprise',
      width: 96,
      render: (_value: unknown, record: DisplayChannelPluginState) => renderEnterpriseTag(record.plugin.isEnterprise),
    },
    {
      title: TEXT.installUrl,
      key: 'installUrl',
      render: (_value: unknown, record: DisplayChannelPluginState) => (
        <Space direction="vertical" size={4}>
          <Typography.Link href={record.plugin.installUrl} target="_blank" rel="noreferrer">
            {TEXT.codeLabel}: {record.plugin.installUrl}
          </Typography.Link>
          {record.plugin.adminUrl ? (
            <Typography.Link href={record.plugin.adminUrl} target="_blank" rel="noreferrer">
              {TEXT.adminLabel}: {record.plugin.adminUrl}
            </Typography.Link>
          ) : (
            <Typography.Text type="secondary">{TEXT.adminLabel}: {TEXT.noAdminUrl}</Typography.Text>
          )}
        </Space>
      ),
    },
    {
      title: TEXT.actions,
      key: 'actions',
      width: 420,
      render: (_value: unknown, record: DisplayChannelPluginState) => {
        const hasConfigRecord = record.status.state && record.status.state !== 'uninstalled';
        const canForceCleanup = hasConfigRecord && !record.status.installed;
        const updateResult = updateResults[record.plugin.id];

        return (
          <Space wrap>
            {record.status.installed ? (
              <>
                {record.enabled ? (
                  <Button
                    size="small"
                    onClick={() => {
                      void runAction(record.plugin.id, TEXT.disable, TEXT.disabling, () => (
                        client.disableChannelPlugin(record.plugin.id)
                      ));
                    }}
                  >
                    {TEXT.disable}
                  </Button>
                ) : (
                  <Button
                    size="small"
                    onClick={() => {
                      void runAction(record.plugin.id, TEXT.enable, TEXT.enabling, () => (
                        client.enableChannelPlugin(record.plugin.id)
                      ));
                    }}
                  >
                    {TEXT.enable}
                  </Button>
                )}
                <Button
                  size="small"
                  loading={Boolean(checkingPluginIds[record.plugin.id])}
                  onClick={() => {
                    void handleCheckUpdate(record.plugin.id);
                  }}
                >
                  {TEXT.checkUpdate}
                </Button>
                {updateResult?.hasUpdate ? (
                  <Button
                    size="small"
                    type="primary"
                    loading={Boolean(updatingPluginIds[record.plugin.id])}
                    onClick={() => {
                      void handleUpdatePlugin(record.plugin.id);
                    }}
                  >
                    {TEXT.update}
                  </Button>
                ) : null}
              </>
            ) : (
              <Button
                size="small"
                type="primary"
                onClick={() => {
                  void runAction(record.plugin.id, TEXT.install, TEXT.installing, () => (
                    client.installChannelPlugin(record.plugin.packageName)
                  ));
                }}
              >
                {TEXT.install}
              </Button>
            )}

            {hasConfigRecord ? (
              <Popconfirm
                title={TEXT.confirmUninstall}
                description={TEXT.uninstallDesc}
                onConfirm={() => (
                  runAction(record.plugin.id, TEXT.uninstall, TEXT.uninstalling, () => (
                    client.uninstallChannelPlugin(record.plugin.id)
                  ))
                )}
              >
                <Button size="small" danger>
                  {TEXT.uninstall}
                </Button>
              </Popconfirm>
            ) : null}

            {canForceCleanup ? (
              <Popconfirm
                title={CLEANUP_TEXT.confirm}
                description={CLEANUP_TEXT.description}
                onConfirm={() => (
                  runAction(record.plugin.id, CLEANUP_TEXT.action, CLEANUP_TEXT.loading, () => (
                    client.cleanupChannelPlugin(record.plugin.id)
                  ))
                )}
              >
                <Button size="small" danger type="dashed">
                  {CLEANUP_TEXT.action}
                </Button>
              </Popconfirm>
            ) : null}

            {record.plugin.settingsTarget ? (
              <Button
                size="small"
                onClick={() => {
                  const target = record.plugin.settingsTarget;
                  if (target) {
                    onOpenSettings?.(target);
                  }
                }}
              >
                {TEXT.configure}
              </Button>
            ) : (
              <Button size="small" disabled>
                {TEXT.notAvailable}
              </Button>
            )}
          </Space>
        );
      },
    },
  ];

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <div>
        <Typography.Title level={2} style={{ marginBottom: 4 }}>
          {TEXT.title}
        </Typography.Title>
        <Typography.Text type="secondary">{TEXT.desc}</Typography.Text>
      </div>

      {query.error ? <Alert type="error" showIcon message={query.error} /> : null}
      <StatusCacheInfo cache={query.data?.cache} staleLabel="当前先显示缓存插件状态，后台会自动同步真实结果" />

      <Alert type="info" showIcon message={TEXT.configInChannels} />

      <Card
        title={TEXT.summaryTitle}
        extra={(
          <Space wrap size={isMobile ? 'small' : 'middle'}>
            <Button size={isMobile ? 'small' : 'middle'} onClick={() => void reload()} loading={query.loading}>
              刷新状态
            </Button>
            <Button
              size={isMobile ? 'small' : 'middle'}
              onClick={() => {
                void handleCheckAllUpdates();
              }}
              loading={checkingAllUpdates}
            >
              {TEXT.checkAllUpdates}
            </Button>
          </Space>
        )}
      >
        <Space wrap size={12} style={{ display: 'flex', marginBottom: 16 }}>
          {[
            { key: 'all' as const, title: TEXT.statTotal, value: stats.total },
            { key: 'enabled' as const, title: TEXT.statEnabled, value: stats.enabled },
            { key: 'installed-disabled' as const, title: TEXT.statInstalledDisabled, value: stats.installedDisabled },
            { key: 'not-installed' as const, title: TEXT.statNotInstalled, value: stats.notInstalled },
          ].map((stat) => {
            const active = filter === stat.key;
            return (
              <Card
                key={stat.key}
                size="small"
                hoverable
                onClick={() => handleFilterClick(stat.key)}
                style={{
                  width: isMobile ? 'calc(50% - 6px)' : 132,
                  minWidth: isMobile ? 0 : 132,
                  cursor: 'pointer',
                  borderColor: active ? '#1677ff' : undefined,
                  background: active ? '#f0f5ff' : undefined,
                }}
                bodyStyle={{ padding: '12px 14px' }}
              >
                <Statistic title={stat.title} value={stat.value} />
              </Card>
            );
          })}
        </Space>
        <Typography.Text type="secondary" style={{ display: 'block', marginBottom: 16 }}>
          {TEXT.currentFilter}: {getFilterLabel(filter)}
        </Typography.Text>

        {isMobile ? (
          <Space direction="vertical" size={12} style={{ width: '100%' }}>
            {filteredPlugins.map((record, index) => {
              const updateResult = updateResults[record.plugin.id];
              const hasConfigRecord = Boolean(record.status.installed || record.status.state === 'configured');
              const canForceCleanup = !record.status.installed && hasConfigRecord;

              return (
                <Card
                  key={record.plugin.id}
                  size="small"
                  title={(
                    <Space wrap size={6}>
                      <Typography.Text strong>{record.plugin.name}</Typography.Text>
                      <Tag>{index + 1}</Tag>
                      {renderEnterpriseTag(record.plugin.isEnterprise)}
                    </Space>
                  )}
                >
                  <Space direction="vertical" size={10} style={{ width: '100%' }}>
                    <Typography.Text>{TEXT.packageName}: {record.plugin.packageName}</Typography.Text>
                    {record.plugin.installUrl ? (
                      <Typography.Text>{TEXT.installUrl}: {record.plugin.installUrl}</Typography.Text>
                    ) : null}
                    {renderInstallStatus(record, updateResult)}
                    <Space wrap>
                      {record.status.installed ? (
                        <>
                          {record.status.state === 'loaded' ? (
                            <Button
                              size="small"
                              onClick={() => {
                                void runAction(record.plugin.id, TEXT.disable, TEXT.disabling, () => client.disableChannelPlugin(record.plugin.id));
                              }}
                            >
                              {TEXT.disable}
                            </Button>
                          ) : (
                            <Button
                              size="small"
                              type="primary"
                              onClick={() => {
                                void runAction(record.plugin.id, TEXT.enable, TEXT.enabling, () => client.enableChannelPlugin(record.plugin.id));
                              }}
                            >
                              {TEXT.enable}
                            </Button>
                          )}
                          <Button
                            size="small"
                            loading={Boolean(checkingPluginIds[record.plugin.id])}
                            onClick={() => {
                              void handleCheckUpdate(record.plugin.id);
                            }}
                          >
                            {TEXT.checkUpdate}
                          </Button>
                          {updateResult?.hasUpdate ? (
                            <Button
                              size="small"
                              type="primary"
                              loading={Boolean(updatingPluginIds[record.plugin.id])}
                              onClick={() => {
                                void handleUpdatePlugin(record.plugin.id);
                              }}
                            >
                              {TEXT.update}
                            </Button>
                          ) : null}
                        </>
                      ) : (
                        <Button
                          size="small"
                          type="primary"
                          onClick={() => {
                            void runAction(record.plugin.id, TEXT.install, TEXT.installing, () => client.installChannelPlugin(record.plugin.packageName));
                          }}
                        >
                          {TEXT.install}
                        </Button>
                      )}
                      {hasConfigRecord ? (
                        <Popconfirm
                          title={TEXT.confirmUninstall}
                          description={TEXT.uninstallDesc}
                          onConfirm={() => runAction(record.plugin.id, TEXT.uninstall, TEXT.uninstalling, () => client.uninstallChannelPlugin(record.plugin.id))}
                        >
                          <Button size="small" danger>{TEXT.uninstall}</Button>
                        </Popconfirm>
                      ) : null}
                      {canForceCleanup ? (
                        <Popconfirm
                          title={CLEANUP_TEXT.confirm}
                          description={CLEANUP_TEXT.description}
                          onConfirm={() => runAction(record.plugin.id, CLEANUP_TEXT.action, CLEANUP_TEXT.loading, () => client.cleanupChannelPlugin(record.plugin.id))}
                        >
                          <Button size="small" danger type="dashed">{CLEANUP_TEXT.action}</Button>
                        </Popconfirm>
                      ) : null}
                      {record.plugin.settingsTarget ? (
                        <Button
                          size="small"
                          onClick={() => {
                            const target = record.plugin.settingsTarget;
                            if (target) {
                              onOpenSettings?.(target);
                            }
                          }}
                        >
                          {TEXT.configure}
                        </Button>
                      ) : null}
                    </Space>
                  </Space>
                </Card>
              );
            })}
          </Space>
        ) : (
          <Table
            rowKey={(record) => record.plugin.id}
            loading={query.loading && !query.error}
            dataSource={filteredPlugins}
            columns={columns}
            pagination={false}
          />
        )}
      </Card>

      {latestActionLog ? (
        <div ref={latestActionLogRef}>
        <Card title={TEXT.latestActionLog}>
          <Descriptions
            size="small"
            column={1}
            items={[
              { key: 'plugin', label: TEXT.logPlugin, children: latestActionLog.pluginName },
              { key: 'action', label: TEXT.logAction, children: latestActionLog.actionLabel },
              { key: 'time', label: TEXT.logTime, children: latestActionLog.createdAt },
            ]}
            style={{ marginBottom: 16 }}
          />
          <Space direction="vertical" size={16} style={{ width: '100%' }}>
            {renderCommandOutput(TEXT.logProgress, latestActionLog.statusMessages?.join('\n'))}
            {renderCommandOutput(TEXT.logStdout, latestActionLog.result.stdout)}
            {renderCommandOutput(TEXT.logStderr, latestActionLog.result.stderr)}
            {!latestActionLog.statusMessages?.length
            && !latestActionLog.result.stdout?.trim()
            && !latestActionLog.result.stderr?.trim() ? (
              <Typography.Text type="secondary">{TEXT.logEmpty}</Typography.Text>
            ) : null}
          </Space>
        </Card>
        </div>
      ) : null}
    </Space>
  );
}

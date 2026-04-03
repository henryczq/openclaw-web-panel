import {
  ApiOutlined,
  AppstoreOutlined,
  CloudServerOutlined,
  ControlOutlined,
  DeploymentUnitOutlined,
  DownloadOutlined,
  FolderOpenOutlined,
  InfoCircleOutlined,
  LogoutOutlined,
  SafetyCertificateOutlined,
  SettingOutlined,
} from '@ant-design/icons';
import { Alert, App as AntApp, Button, ConfigProvider, Layout, Menu, Space, Spin, Typography } from 'antd';
import { useEffect, useState } from 'react';
import type { ReactNode } from 'react';
import type {
  AdminAuthStatus,
  ChannelPluginSettingsTarget,
} from '@openclaw-web-panel/admin-contract';
import {
  ADMIN_CLIENT_UNAUTHORIZED_EVENT,
  type AdminClient,
} from '@openclaw-web-panel/admin-client';
import { AdminLoginPage } from '../components/auth/AdminLoginPage.js';
import { AppStatus } from '../components/AppStatus.js';
import { useAsyncData } from '../hooks/useAsyncData.js';
import { AboutPage } from '../pages/AboutPage.js';
import { AiPage } from '../pages/AiPage.js';
import { ChannelsPage } from '../pages/ChannelsPage.js';
import { ConfigPage } from '../pages/ConfigPage.js';
import { DiagnosticsPage } from '../pages/DiagnosticsPage.js';
import { EnvironmentsPage } from '../pages/EnvironmentsPage.js';
import { InstallPage } from '../pages/InstallPage.js';
import { PluginsPage } from '../pages/PluginsPage.js';
import { ServiceManagementPage } from '../pages/ServiceManagementPage.js';
import { WorkspacePage } from '../pages/WorkspacePage.js';
import { AdminClientProvider, useAdminClient } from './AdminClientContext.js';
import menuConfig from './admin-menu.config.json' with { type: 'json' };

const TEXT = {
  loggedIn: '\u5f53\u524d\u767b\u5f55',
  logout: '\u9000\u51fa\u767b\u5f55',
  checkingAuth: '\u6b63\u5728\u68c0\u67e5\u767b\u5f55\u72b6\u6001',
  authFailed: '\u767b\u5f55\u72b6\u6001\u68c0\u67e5\u5931\u8d25',
  retry: '\u91cd\u8bd5',
} as const;

const SUPPORTED_MENU_KEYS = [
  'service',
  'channels',
  'ai',
  'workspace',
  'plugins',
  'config',
  'diagnostics',
  'environments',
  'install',
  'about',
] as const;

type AdminMenuKey = (typeof SUPPORTED_MENU_KEYS)[number];
type AdminMenuConfigItem = {
  key: AdminMenuKey;
  label: string;
};

function isAdminMenuKey(value: string): value is AdminMenuKey {
  return (SUPPORTED_MENU_KEYS as readonly string[]).includes(value);
}

const FALLBACK_MENU_ITEMS: AdminMenuConfigItem[] = [
  { key: 'service', label: '鏈嶅姟绠＄悊' },
  { key: 'channels', label: '娓犻亾璁剧疆' },
  { key: 'ai', label: 'AI 閰嶇疆' },
  { key: 'workspace', label: '工作空间' },
  { key: 'plugins', label: '鎻掍欢绠＄悊' },
  { key: 'config', label: '閰嶇疆鏂囦欢' },
  { key: 'diagnostics', label: '閰嶇疆妫€娴?' },
  { key: 'environments', label: '鐜绠＄悊' },
  { key: 'about', label: '鍏充簬' },
];

const MENU_ITEMS = (menuConfig as Array<{ key?: string; label?: string }>).flatMap((item) => (
  typeof item.key === 'string' && typeof item.label === 'string' && isAdminMenuKey(item.key)
    ? [{ key: item.key, label: item.label }]
    : []
));

const RESOLVED_MENU_ITEMS: AdminMenuConfigItem[] = MENU_ITEMS.length > 0 ? MENU_ITEMS : FALLBACK_MENU_ITEMS;
const DEFAULT_MENU_KEY: AdminMenuKey = RESOLVED_MENU_ITEMS[0]?.key ?? 'service';

const MENU_ICONS: Record<AdminMenuKey, ReactNode> = {
  service: <ControlOutlined />,
  channels: <DeploymentUnitOutlined />,
  ai: <ApiOutlined />,
  workspace: <FolderOpenOutlined />,
  plugins: <AppstoreOutlined />,
  config: <SettingOutlined />,
  diagnostics: <SafetyCertificateOutlined />,
  environments: <CloudServerOutlined />,
  install: <DownloadOutlined />,
  about: <InfoCircleOutlined />,
};

function AdminShell({
  authStatus,
  onLogout,
}: {
  authStatus: AdminAuthStatus;
  onLogout: () => Promise<void>;
}) {
  const client = useAdminClient();
  const [currentPage, setCurrentPage] = useState<AdminMenuKey>(DEFAULT_MENU_KEY);
  const [currentChannelTab, setCurrentChannelTab] = useState('feishu');
  const [currentPluginTab, setCurrentPluginTab] = useState('channel');
  const metaQuery = useAsyncData(() => client.getMeta());

  const reloadMeta = async () => {
    await metaQuery.reload().catch(() => undefined);
  };

  let page = <ServiceManagementPage />;
  if (currentPage === 'channels') {
    page = (
      <ChannelsPage
        onChanged={reloadMeta}
        activeTabKey={currentChannelTab}
        onTabChange={setCurrentChannelTab}
        onOpenChannelPlugins={() => {
          setCurrentPluginTab('channel');
          setCurrentPage('plugins');
        }}
      />
    );
  } else if (currentPage === 'environments') {
    page = <EnvironmentsPage onEnvironmentChanged={reloadMeta} />;
  } else if (currentPage === 'ai') {
    page = <AiPage />;
  } else if (currentPage === 'workspace') {
    page = <WorkspacePage onChanged={reloadMeta} />;
  } else if (currentPage === 'config') {
    page = <ConfigPage onConfigSaved={reloadMeta} />;
  } else if (currentPage === 'plugins') {
    page = (
      <PluginsPage
        activeTabKey={currentPluginTab}
        onTabChange={setCurrentPluginTab}
        onOpenChannelSettings={(target: ChannelPluginSettingsTarget) => {
          if (target.menuKey === 'channels') {
            setCurrentChannelTab(target.tabKey);
            setCurrentPage('channels');
            return;
          }

          if (target.menuKey === 'config') {
            setCurrentPage('config');
          }
        }}
      />
    );
  } else if (currentPage === 'diagnostics') {
    page = <DiagnosticsPage />;
  } else if (currentPage === 'install') {
    page = <InstallPage />;
  } else if (currentPage === 'about') {
    page = <AboutPage />;
  }

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Layout.Sider
        width={260}
        theme="light"
        style={{
          borderRight: '1px solid #e5e7eb',
          padding: 20,
          position: 'sticky',
          insetInlineStart: 0,
          top: 0,
          height: '100vh',
          overflow: 'auto',
        }}
      >
        <Space direction="vertical" size={20} style={{ width: '100%' }}>
          <div>
            <Typography.Title level={3} style={{ margin: 0 }}>
              OpenClaw Panel
            </Typography.Title>
            <Typography.Text type="secondary">
              {TEXT.loggedIn}: {authStatus.username || '-'}
            </Typography.Text>
          </div>
          <Menu
            mode="inline"
            selectedKeys={[currentPage]}
            items={RESOLVED_MENU_ITEMS.map((item) => ({
              key: item.key,
              label: item.label,
              icon: MENU_ICONS[item.key],
            }))}
            onClick={(event) => {
              setCurrentPage(event.key as AdminMenuKey);
            }}
          />
          <div style={{ marginTop: 'auto' }}>
            <Space direction="vertical" size={12} style={{ width: '100%' }}>
              <AppStatus meta={metaQuery.data} loading={metaQuery.loading} />
              <Button icon={<LogoutOutlined />} onClick={() => void onLogout()}>
                {TEXT.logout}
              </Button>
            </Space>
          </div>
        </Space>
      </Layout.Sider>
      <Layout.Content style={{ padding: 24 }}>
        {page}
      </Layout.Content>
    </Layout>
  );
}

function AdminAuthGate() {
  const client = useAdminClient();
  const authQuery = useAsyncData(() => client.getAuthStatus());

  useEffect(() => {
    const handleUnauthorized = () => {
      authQuery.setData({
        authenticated: false,
        username: null,
        authMode: authQuery.data?.authMode,
      });
    };

    window.addEventListener(ADMIN_CLIENT_UNAUTHORIZED_EVENT, handleUnauthorized);
    return () => {
      window.removeEventListener(ADMIN_CLIENT_UNAUTHORIZED_EVENT, handleUnauthorized);
    };
  }, [authQuery]);

  if (authQuery.loading && !authQuery.data) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <Spin size="large" tip={TEXT.checkingAuth} />
      </div>
    );
  }

  if (authQuery.error && !authQuery.data) {
    return (
      <div
        style={{
          minHeight: '100vh',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          padding: 24,
        }}
      >
        <Alert
          type="error"
          showIcon
          message={TEXT.authFailed}
          description={authQuery.error}
          action={(
            <Button size="small" onClick={() => void authQuery.reload()}>
              {TEXT.retry}
            </Button>
          )}
        />
      </div>
    );
  }

  if (!authQuery.data?.authenticated) {
    return (
      <AdminLoginPage
        authStatusHint={authQuery.data}
        onLoggedIn={(status) => {
          authQuery.setData(status);
        }}
      />
    );
  }

  return (
    <AdminShell
      authStatus={authQuery.data}
      onLogout={async () => {
        const status = await client.logout();
        authQuery.setData(status);
      }}
    />
  );
}

export function AdminApp({ client }: { client: AdminClient }) {
  return (
    <AdminClientProvider client={client}>
      <ConfigProvider
        theme={{
          token: {
            colorPrimary: '#0f766e',
            colorBgLayout: '#f5f7f4',
            borderRadius: 12,
            fontFamily: '"Segoe UI", "PingFang SC", "Microsoft YaHei", sans-serif',
          },
        }}
      >
        <AntApp>
          <AdminAuthGate />
        </AntApp>
      </ConfigProvider>
    </AdminClientProvider>
  );
}

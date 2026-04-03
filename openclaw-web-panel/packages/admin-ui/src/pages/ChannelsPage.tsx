import { Space, Tabs } from 'antd';
import { useEffect, useMemo } from 'react';
import type { CSSProperties } from 'react';
import { DingtalkSettingsPage } from './channels/DingtalkSettingsPage.js';
import { FeishuSettingsPage } from './channels/FeishuSettingsPage.js';
import { QqSettingsPage } from './channels/QqSettingsPage.js';
import { TelegramSettingsPage } from './channels/TelegramSettingsPage.js';
import { WechatMpSettingsPage } from './channels/WechatMpSettingsPage.js';
import { WecomAppSettingsPage } from './channels/WecomAppSettingsPage.js';
import { WecomBotSettingsPage } from './channels/WecomBotSettingsPage.js';
import { WecomKfSettingsPage } from './channels/WecomKfSettingsPage.js';
import { WeixinSettingsPage } from './channels/WeixinSettingsPage.js';
import { useAdminClient } from '../app/AdminClientContext.js';
import { StatusCacheInfo } from '../components/status-cache/StatusCacheInfo.js';
import { useAsyncData } from '../hooks/useAsyncData.js';

const CHANNEL_TAB_TITLES: Record<string, string> = {
  feishu: '飞书',
  'dingtalk-connector': '钉钉',
  qqbot: 'QQ',
  'openclaw-weixin': '微信',
  'wechat-mp': '微信公众号',
  telegram: 'Telegram',
  wecom: '企业微信机器人',
  'wecom-app': '企业微信应用',
  'wecom-kf': '企业微信客服',
};

function getTabLabelStyle(installed?: boolean, enabled?: boolean): CSSProperties {
  if (!installed) {
    return { color: '#999' };
  }
  if (enabled) {
    return { color: '#52c41a', fontWeight: 600 };
  }
  return { color: '#faad14' };
}

function renderChannelTabLabel(
  title: string,
  installed?: boolean,
  enabled?: boolean,
) {
  return <span style={getTabLabelStyle(installed, enabled)}>{title}</span>;
}

export function ChannelsPage({
  onChanged,
  activeTabKey,
  onTabChange,
  onOpenChannelPlugins,
}: {
  onChanged?: () => void;
  activeTabKey?: string;
  onTabChange?: (tabKey: string) => void;
  onOpenChannelPlugins?: () => void;
}) {
  const client = useAdminClient();
  const channelPluginsQuery = useAsyncData(() => client.getChannelPluginsState());

  useEffect(() => {
    if (!channelPluginsQuery.data?.cache?.refreshing) {
      return undefined;
    }

    const timer = window.setTimeout(() => {
      void channelPluginsQuery.reload().catch(() => undefined);
    }, 1500);

    return () => window.clearTimeout(timer);
  }, [channelPluginsQuery, channelPluginsQuery.data?.cache?.refreshing]);

  const handleChanged = () => {
    void channelPluginsQuery.reload().catch(() => undefined);
    onChanged?.();
  };

  const pluginStateByTab = useMemo(() => {
    const state = new Map<string, {
      installed: boolean;
      enabled: boolean;
      pluginName: string;
      packageName: string;
      label: string;
      adminUrl?: string;
    }>();

    for (const plugin of channelPluginsQuery.data?.plugins || []) {
      const target = plugin.plugin.settingsTarget;
      if (target?.menuKey !== 'channels') {
        continue;
      }

      state.set(target.tabKey, {
        installed: plugin.status.installed,
        enabled: plugin.enabled,
        pluginName: plugin.plugin.name,
        packageName: plugin.plugin.packageName,
        label: target.label || plugin.plugin.name,
        adminUrl: plugin.plugin.adminUrl,
      });
    }

    return state;
  }, [channelPluginsQuery.data]);

  const getChannelTitle = (tabKey: string) => (
    pluginStateByTab.get(tabKey)?.label
    || pluginStateByTab.get(tabKey)?.pluginName
    || CHANNEL_TAB_TITLES[tabKey]
    || tabKey
  );

  return (
    <Space direction="vertical" size={12} style={{ width: '100%' }}>
      <StatusCacheInfo
        cache={channelPluginsQuery.data?.cache}
        staleLabel="插件状态可能稍旧，后台会自动同步。"
      />

      <Tabs
        activeKey={activeTabKey}
        onChange={onTabChange}
        items={[
          {
            key: 'feishu',
            label: renderChannelTabLabel(
              getChannelTitle('feishu'),
              pluginStateByTab.get('feishu')?.installed,
              pluginStateByTab.get('feishu')?.enabled,
            ),
            children: (
              <FeishuSettingsPage
                onChanged={handleChanged}
                pluginInstalled={pluginStateByTab.get('feishu')?.installed}
                pluginEnabled={pluginStateByTab.get('feishu')?.enabled}
                pluginName={pluginStateByTab.get('feishu')?.pluginName}
                adminUrl={pluginStateByTab.get('feishu')?.adminUrl}
                onOpenChannelPlugins={onOpenChannelPlugins}
              />
            ),
          },
          {
            key: 'dingtalk-connector',
            label: renderChannelTabLabel(
              getChannelTitle('dingtalk-connector'),
              pluginStateByTab.get('dingtalk-connector')?.installed,
              pluginStateByTab.get('dingtalk-connector')?.enabled,
            ),
            children: (
            <DingtalkSettingsPage
              onChanged={handleChanged}
              pluginInstalled={pluginStateByTab.get('dingtalk-connector')?.installed}
              pluginEnabled={pluginStateByTab.get('dingtalk-connector')?.enabled}
              pluginName={pluginStateByTab.get('dingtalk-connector')?.pluginName}
              pluginPackageName={pluginStateByTab.get('dingtalk-connector')?.packageName}
              adminUrl={pluginStateByTab.get('dingtalk-connector')?.adminUrl}
              onOpenChannelPlugins={onOpenChannelPlugins}
            />
            ),
          },
          {
            key: 'qqbot',
            label: renderChannelTabLabel(
              getChannelTitle('qqbot'),
              pluginStateByTab.get('qqbot')?.installed,
              pluginStateByTab.get('qqbot')?.enabled,
            ),
            children: (
              <QqSettingsPage
                onChanged={handleChanged}
                pluginInstalled={pluginStateByTab.get('qqbot')?.installed}
                pluginEnabled={pluginStateByTab.get('qqbot')?.enabled}
                pluginName={pluginStateByTab.get('qqbot')?.pluginName}
                pluginPackageName={pluginStateByTab.get('qqbot')?.packageName}
                adminUrl={pluginStateByTab.get('qqbot')?.adminUrl}
                onOpenChannelPlugins={onOpenChannelPlugins}
              />
            ),
          },
          {
            key: 'openclaw-weixin',
            label: renderChannelTabLabel(
              getChannelTitle('openclaw-weixin'),
              pluginStateByTab.get('openclaw-weixin')?.installed,
              pluginStateByTab.get('openclaw-weixin')?.enabled,
            ),
            children: (
              <WeixinSettingsPage
                onChanged={handleChanged}
                pluginInstalled={pluginStateByTab.get('openclaw-weixin')?.installed}
                pluginEnabled={pluginStateByTab.get('openclaw-weixin')?.enabled}
                pluginName={pluginStateByTab.get('openclaw-weixin')?.pluginName}
                adminUrl={pluginStateByTab.get('openclaw-weixin')?.adminUrl}
                onOpenChannelPlugins={onOpenChannelPlugins}
              />
            ),
          },
          {
            key: 'wechat-mp',
            label: renderChannelTabLabel(
              getChannelTitle('wechat-mp'),
              pluginStateByTab.get('wechat-mp')?.installed,
              pluginStateByTab.get('wechat-mp')?.enabled,
            ),
            children: (
              <WechatMpSettingsPage
                onChanged={handleChanged}
                pluginInstalled={pluginStateByTab.get('wechat-mp')?.installed}
                pluginEnabled={pluginStateByTab.get('wechat-mp')?.enabled}
                pluginName={pluginStateByTab.get('wechat-mp')?.pluginName}
                adminUrl={pluginStateByTab.get('wechat-mp')?.adminUrl}
                onOpenChannelPlugins={onOpenChannelPlugins}
              />
            ),
          },
          {
            key: 'wecom',
            label: renderChannelTabLabel(
              getChannelTitle('wecom'),
              pluginStateByTab.get('wecom')?.installed,
              pluginStateByTab.get('wecom')?.enabled,
            ),
            children: (
              <WecomBotSettingsPage
                onChanged={handleChanged}
                pluginInstalled={pluginStateByTab.get('wecom')?.installed}
                pluginEnabled={pluginStateByTab.get('wecom')?.enabled}
                pluginName={pluginStateByTab.get('wecom')?.pluginName}
                adminUrl={pluginStateByTab.get('wecom')?.adminUrl}
                onOpenChannelPlugins={onOpenChannelPlugins}
              />
            ),
          },
          {
            key: 'wecom-app',
            label: renderChannelTabLabel(
              getChannelTitle('wecom-app'),
              pluginStateByTab.get('wecom-app')?.installed,
              pluginStateByTab.get('wecom-app')?.enabled,
            ),
            children: (
              <WecomAppSettingsPage
                onChanged={handleChanged}
                pluginInstalled={pluginStateByTab.get('wecom-app')?.installed}
                pluginEnabled={pluginStateByTab.get('wecom-app')?.enabled}
                pluginName={pluginStateByTab.get('wecom-app')?.pluginName}
                adminUrl={pluginStateByTab.get('wecom-app')?.adminUrl}
                onOpenChannelPlugins={onOpenChannelPlugins}
              />
            ),
          },
          {
            key: 'wecom-kf',
            label: renderChannelTabLabel(
              getChannelTitle('wecom-kf'),
              pluginStateByTab.get('wecom-kf')?.installed,
              pluginStateByTab.get('wecom-kf')?.enabled,
            ),
            children: (
              <WecomKfSettingsPage
                onChanged={handleChanged}
                pluginInstalled={pluginStateByTab.get('wecom-kf')?.installed}
                pluginEnabled={pluginStateByTab.get('wecom-kf')?.enabled}
                pluginName={pluginStateByTab.get('wecom-kf')?.pluginName}
                adminUrl={pluginStateByTab.get('wecom-kf')?.adminUrl}
                onOpenChannelPlugins={onOpenChannelPlugins}
              />
            ),
          },
          {
            key: 'telegram',
            label: renderChannelTabLabel(
              getChannelTitle('telegram'),
              pluginStateByTab.get('telegram')?.installed,
              pluginStateByTab.get('telegram')?.enabled,
            ),
            children: (
              <TelegramSettingsPage
                onChanged={handleChanged}
                pluginInstalled={pluginStateByTab.get('telegram')?.installed}
                pluginEnabled={pluginStateByTab.get('telegram')?.enabled}
                pluginName={pluginStateByTab.get('telegram')?.pluginName}
                adminUrl={pluginStateByTab.get('telegram')?.adminUrl}
                onOpenChannelPlugins={onOpenChannelPlugins}
              />
            ),
          },
        ]}
      />
    </Space>
  );
}

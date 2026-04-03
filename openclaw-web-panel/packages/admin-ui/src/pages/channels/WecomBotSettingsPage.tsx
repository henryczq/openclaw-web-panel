import { Alert, App, Button, Card, Form, Space, Typography } from 'antd';
import { useEffect, useState } from 'react';
import { useAdminClient } from '../../app/AdminClientContext.js';
import { WecomBotOnboardModal } from '../../components/wecom/WecomBotOnboardModal.js';
import { useManagedWecomChannel } from '../../hooks/channels/useManagedWecomChannel.js';
import { buildPayload, getFormValues, type WecomBotFormValues } from './wecom-bot/wecomBotFormUtils.js';
import { WecomBotConfigCard, WecomBotIntroAlert } from './wecom-bot/WecomBotSettingsSections.js';
import {
  ChannelPluginBlockOverlay,
  type ChannelPluginGuardProps,
} from './shared/channelPluginGuard.js';

export function WecomBotSettingsPage({
  onChanged,
  pluginInstalled,
  pluginEnabled,
  pluginName,
  adminUrl,
  onOpenChannelPlugins,
}: {
  onChanged?: () => void;
} & ChannelPluginGuardProps) {
  const client = useAdminClient();
  const { message } = App.useApp();
  const [form] = Form.useForm<WecomBotFormValues>();
  const { channel, loading, error, refresh } = useManagedWecomChannel('wecom');
  const [bootstrapOpen, setBootstrapOpen] = useState(false);
  const [onboardOpen, setOnboardOpen] = useState(false);

  useEffect(() => {
    form.setFieldsValue(getFormValues((channel?.raw || {}) as Record<string, unknown>, { pluginInstalled, pluginEnabled }));
  }, [channel, form, pluginEnabled, pluginInstalled]);

  const syncChanged = async () => {
    await refresh();
    onChanged?.();
  };

  const handleDelete = async () => {
    try {
      await client.deleteManagedWecomChannel('wecom');
      await syncChanged();
      message.success('企业微信机器人配置已删除');
    } catch (requestError) {
      message.error(requestError instanceof Error ? requestError.message : '删除配置失败');
    }
  };

  const handleSave = async () => {
    try {
      const values = await form.validateFields();
      await client.saveManagedWecomChannel('wecom', buildPayload(values));
      await syncChanged();
      message.success('企业微信机器人配置已保存');
    } catch (requestError) {
      if (requestError instanceof Error) {
        message.error(requestError.message);
      }
    }
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <WecomBotIntroAlert />

      {error ? <Alert type="error" showIcon message={error} /> : null}

      {pluginInstalled === false ? (
        <Card>
          <Space direction="vertical" size={10} style={{ width: '100%' }}>
            <Typography.Title level={5} style={{ margin: 0 }}>
              一键扫码配置
            </Typography.Title>
            <Typography.Text type="secondary">
              当前还没有安装企业微信机器人插件。你可以直接扫码完成首次接入，页面会按顺序执行：
              1. 扫码授权获取 Bot ID / Secret
              2. 安装 `@wecom/wecom-openclaw-plugin`
              3. 写入 `channels.wecom`
              4. 补齐 `plugins.allow` / `tools.alsoAllow`
              5. 配置完成后由你确认是否重启 Gateway
            </Typography.Text>
            <Button type="primary" onClick={() => setBootstrapOpen(true)} style={{ alignSelf: 'flex-start' }}>
              一键扫码配置
            </Button>
          </Space>
        </Card>
      ) : null}

      <ChannelPluginBlockOverlay
        pluginInstalled={pluginInstalled}
        pluginEnabled={pluginEnabled}
        pluginName={pluginName}
        adminUrl={adminUrl}
        onOpenChannelPlugins={onOpenChannelPlugins}
        minHeight={360}
      >
        <WecomBotConfigCard
          form={form}
          loading={loading}
          canSendActive={channel?.canSendActive}
          pluginInstalled={pluginInstalled}
          pluginEnabled={pluginEnabled}
          pluginName={pluginName}
          adminUrl={adminUrl}
          onOpenChannelPlugins={onOpenChannelPlugins}
          onOpenOnboard={() => setOnboardOpen(true)}
          onRefresh={() => void refresh()}
          onDelete={() => void handleDelete()}
          onSave={() => void handleSave()}
        />
      </ChannelPluginBlockOverlay>

      <WecomBotOnboardModal
        open={bootstrapOpen}
        bootstrapPlugin
        onClose={() => setBootstrapOpen(false)}
        onApplied={async () => {
          await syncChanged();
        }}
      />

      <WecomBotOnboardModal
        open={onboardOpen}
        onClose={() => setOnboardOpen(false)}
        onApplied={async () => {
          await syncChanged();
        }}
      />
    </Space>
  );
}

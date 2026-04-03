import { Alert, App, Button, Card, Form, Space, Typography } from 'antd';
import { useEffect } from 'react';
import { useAdminClient } from '../../app/AdminClientContext.js';
import { FeishuAccountsTable } from '../../components/feishu/FeishuAccountsTable.js';
import { FeishuBotOnboardModal } from '../../components/feishu/FeishuBotOnboardModal.js';
import {
  buildFeishuChannelPayload,
  EMPTY_FEISHU_POLICY_OPTIONS,
  toFeishuFormValues,
  type FeishuFormValues,
} from '../../components/feishu/feishuFormUtils.js';
import { useAsyncData } from '../../hooks/useAsyncData.js';
import { useState } from 'react';
import {
  FeishuDefaultConfigCard,
  FeishuGroupOverridesSection,
  FeishuIntroHeader,
} from './feishu/FeishuSettingsSections.js';
import {
  ChannelPluginBlockOverlay,
  type ChannelPluginGuardProps,
} from './shared/channelPluginGuard.js';

export function FeishuSettingsPage({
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
  const query = useAsyncData(() => client.getFeishuSettings());
  const [form] = Form.useForm<FeishuFormValues>();
  const [bootstrapOpen, setBootstrapOpen] = useState(false);

  useEffect(() => {
    form.setFieldsValue(toFeishuFormValues(query.data?.defaultAccount || null, pluginInstalled, pluginEnabled));
  }, [form, pluginEnabled, pluginInstalled, query.data]);

  const handleSaveDefault = async () => {
    try {
      const values = await form.validateFields();
      await client.saveFeishuAccount('default', buildFeishuChannelPayload(values));
      await query.reload();
      onChanged?.();
      message.success('默认飞书配置已保存');
    } catch (error) {
      if (error instanceof Error) {
        message.error(error.message);
      }
    }
  };

  const handleChanged = async () => {
    await query.reload();
    onChanged?.();
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <FeishuIntroHeader />

      {query.error ? <Alert type="error" showIcon message={query.error} /> : null}

      {pluginInstalled === false ? (
        <Card>
          <Space direction="vertical" size={10} style={{ width: '100%' }}>
            <Typography.Title level={5} style={{ margin: 0 }}>
              一键扫码配置
            </Typography.Title>
            <Typography.Text type="secondary">
              当前还没有安装飞书插件。你可以直接扫码完成首个飞书账号接入，页面会按顺序执行：
              1. 扫码授权获取 App ID / Secret
              2. 安装 `@larksuite/openclaw-lark`
              3. 写入 `openclaw.json`
              4. 关闭内置 `feishu` 配置项
              5. 由你确认是否重启 Gateway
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
        minHeight={520}
      >
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <FeishuDefaultConfigCard
            form={form}
            configPath={query.data?.configPath}
            policyOptions={query.data?.policyOptions || EMPTY_FEISHU_POLICY_OPTIONS}
            pluginInstalled={pluginInstalled}
            pluginEnabled={pluginEnabled}
            pluginName={pluginName}
            adminUrl={adminUrl}
            onOpenChannelPlugins={onOpenChannelPlugins}
            onSave={() => void handleSaveDefault()}
          />

          {query.data?.defaultAccount ? (
            <FeishuGroupOverridesSection
              account={query.data.defaultAccount}
              policyOptions={query.data.policyOptions}
              onChanged={handleChanged}
            />
          ) : null}

          {query.data ? (
            <Card>
              <FeishuAccountsTable settings={query.data} onChanged={handleChanged} />
            </Card>
          ) : null}
        </Space>
      </ChannelPluginBlockOverlay>

      <FeishuBotOnboardModal
        open={bootstrapOpen}
        existingAccountIds={query.data?.accounts.map((item) => item.accountId) || []}
        hasDefaultAccount={Boolean(query.data?.defaultAccount?.configured)}
        bootstrapPlugin
        onClose={() => setBootstrapOpen(false)}
        onApplied={async () => {
          await query.reload();
          onChanged?.();
        }}
      />
    </Space>
  );
}

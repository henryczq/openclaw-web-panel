import { App, Form, Alert, Space } from 'antd';
import { useEffect, useState } from 'react';
import type { WeixinAccount } from '@openclaw-web-panel/admin-contract';
import {
  WEIXIN_CUSTOM_OPTION_VALUE,
  WEIXIN_DEFAULT_BASE_URL,
  WEIXIN_DEFAULT_CDN_BASE_URL,
} from '../../components/weixin/weixinOptionConfig.js';
import { useAdminClient } from '../../app/AdminClientContext.js';
import { useAsyncData } from '../../hooks/useAsyncData.js';
import {
  numberOrUndefined,
  resolveSelectedUrl,
  toAccountFormValues,
  toDefaultFormValues,
  trimToUndefined,
  type WeixinAccountFormValues,
  type WeixinDefaultFormValues,
} from './weixin/weixinFormUtils.js';
import {
  WeixinAccountModal,
  WeixinAccountsCard,
  WeixinDefaultConfigCard,
  WeixinIntroAlert,
} from './weixin/WeixinSettingsSections.js';
import {
  ChannelPluginBlockOverlay,
  isChannelPluginReady,
  type ChannelPluginGuardProps,
} from './shared/channelPluginGuard.js';

export function WeixinSettingsPage({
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
  const query = useAsyncData(() => client.getWeixinSettings());
  const [defaultForm] = Form.useForm<WeixinDefaultFormValues>();
  const [accountForm] = Form.useForm<WeixinAccountFormValues>();
  const [accountModalOpen, setAccountModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<WeixinAccount | null>(null);
  const pluginReady = isChannelPluginReady({ pluginInstalled, pluginEnabled });

  const defaultBaseUrlPreset = Form.useWatch('baseUrlPreset', defaultForm);
  const defaultCdnBaseUrlPreset = Form.useWatch('cdnBaseUrlPreset', defaultForm);
  const accountBaseUrlPreset = Form.useWatch('baseUrlPreset', accountForm);
  const accountCdnBaseUrlPreset = Form.useWatch('cdnBaseUrlPreset', accountForm);

  useEffect(() => {
    defaultForm.setFieldsValue(toDefaultFormValues(query.data?.defaultAccount || null, { pluginInstalled, pluginEnabled }));
  }, [defaultForm, pluginEnabled, pluginInstalled, query.data]);

  const handleCloseAccountModal = () => {
    setAccountModalOpen(false);
    setEditingAccount(null);
    accountForm.resetFields();
  };

  const handleSaveDefault = async () => {
    try {
      const values = await defaultForm.validateFields();
      await client.saveWeixinDefault({
        enabled: values.enabled,
        name: trimToUndefined(values.name),
        baseUrl: resolveSelectedUrl(values.baseUrlPreset, values.baseUrlValue, WEIXIN_DEFAULT_BASE_URL),
        cdnBaseUrl: resolveSelectedUrl(values.cdnBaseUrlPreset, values.cdnBaseUrlValue, WEIXIN_DEFAULT_CDN_BASE_URL),
        routeTag: numberOrUndefined(values.routeTag),
        logUploadUrl: trimToUndefined(values.logUploadUrl),
      });
      await query.reload();
      onChanged?.();
      message.success('微信默认配置已保存');
    } catch (error) {
      if (error instanceof Error) {
        message.error(error.message);
      }
    }
  };

  const handleOpenAddAccount = () => {
    setEditingAccount(null);
    accountForm.resetFields();
    accountForm.setFieldsValue(toAccountFormValues(null));
    setAccountModalOpen(true);
  };

  const handleOpenEditAccount = (account: WeixinAccount) => {
    setEditingAccount(account);
    accountForm.resetFields();
    accountForm.setFieldsValue(toAccountFormValues(account));
    setAccountModalOpen(true);
  };

  const handleSaveAccount = async () => {
    try {
      const values = await accountForm.validateFields();
      const accountId = editingAccount ? editingAccount.accountId : String(values.accountId || '').trim();

      await client.saveWeixinAccount(accountId, {
        name: trimToUndefined(values.name),
        enabled: values.enabled,
        baseUrl: resolveSelectedUrl(values.baseUrlPreset, values.baseUrlValue, WEIXIN_DEFAULT_BASE_URL),
        cdnBaseUrl: resolveSelectedUrl(values.cdnBaseUrlPreset, values.cdnBaseUrlValue, WEIXIN_DEFAULT_CDN_BASE_URL),
        routeTag: numberOrUndefined(values.routeTag),
      });

      handleCloseAccountModal();
      await query.reload();
      onChanged?.();
      message.success(editingAccount ? '微信账号已更新' : '微信账号已添加');
    } catch (error) {
      if (error instanceof Error) {
        message.error(error.message);
      }
    }
  };

  const handleDeleteAccount = async (accountId: string) => {
    try {
      await client.deleteWeixinAccount(accountId);
      await query.reload();
      onChanged?.();
      message.success('微信账号已删除');
    } catch (error) {
      if (error instanceof Error) {
        message.error(error.message);
      }
    }
  };

  const handleToggleEnabled = async (accountId: string, enabled: boolean) => {
    try {
      await client.setWeixinAccountEnabled(accountId, enabled);
      await query.reload();
      onChanged?.();
      message.success(`微信账号已${enabled ? '启用' : '禁用'}`);
    } catch (error) {
      if (error instanceof Error) {
        message.error(error.message);
      }
    }
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <WeixinIntroAlert />
      {query.error ? <Alert type="error" showIcon message={query.error} /> : null}

      <ChannelPluginBlockOverlay
        pluginInstalled={pluginInstalled}
        pluginEnabled={pluginEnabled}
        pluginName={pluginName}
        adminUrl={adminUrl}
        onOpenChannelPlugins={onOpenChannelPlugins}
        minHeight={520}
      >
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <WeixinDefaultConfigCard
            defaultForm={defaultForm}
            loading={query.loading}
            configPath={query.data?.configPath || '-'}
            defaultBaseUrlPreset={defaultBaseUrlPreset}
            defaultCdnBaseUrlPreset={defaultCdnBaseUrlPreset}
            pluginInstalled={pluginInstalled}
            pluginEnabled={pluginEnabled}
            pluginName={pluginName}
            adminUrl={adminUrl}
            onOpenChannelPlugins={onOpenChannelPlugins}
            onRefresh={() => void query.reload()}
            onSave={() => void handleSaveDefault()}
            onBaseUrlPresetChange={(value) => {
              if (value !== WEIXIN_CUSTOM_OPTION_VALUE) {
                defaultForm.setFieldValue('baseUrlValue', value);
              }
            }}
            onCdnBaseUrlPresetChange={(value) => {
              if (value !== WEIXIN_CUSTOM_OPTION_VALUE) {
                defaultForm.setFieldValue('cdnBaseUrlValue', value);
              }
            }}
          />

          <WeixinAccountsCard
            accounts={query.data?.accounts || []}
            loading={query.loading}
            onRefresh={() => void query.reload()}
            onAddAccount={handleOpenAddAccount}
            onEditAccount={handleOpenEditAccount}
            onDeleteAccount={(accountId) => void handleDeleteAccount(accountId)}
            onToggleEnabled={(accountId, enabled) => void handleToggleEnabled(accountId, enabled)}
          />
        </Space>
      </ChannelPluginBlockOverlay>

      {pluginReady ? (
        <WeixinAccountModal
          accountForm={accountForm}
          open={accountModalOpen}
          editingAccount={editingAccount}
          accountBaseUrlPreset={accountBaseUrlPreset}
          accountCdnBaseUrlPreset={accountCdnBaseUrlPreset}
          onBaseUrlPresetChange={(value) => {
            if (value !== WEIXIN_CUSTOM_OPTION_VALUE) {
              accountForm.setFieldValue('baseUrlValue', value);
            }
          }}
          onCdnBaseUrlPresetChange={(value) => {
            if (value !== WEIXIN_CUSTOM_OPTION_VALUE) {
              accountForm.setFieldValue('cdnBaseUrlValue', value);
            }
          }}
          onCancel={handleCloseAccountModal}
          onSave={() => void handleSaveAccount()}
        />
      ) : null}
    </Space>
  );
}

import { App, Alert, Form, Space } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import type { WechatMpAccountRecord } from '@openclaw-web-panel/admin-contract';
import { useAdminClient } from '../../app/AdminClientContext.js';
import { useWechatMpChannel } from '../../hooks/channels/useWechatMpChannel.js';
import {
  buildPayload,
  getAccountFormValues,
  getBaseFormValues,
  type WechatMpAccountFormValues,
  type WechatMpBaseFormValues,
} from './wechat-mp/wechatMpFormUtils.js';
import {
  WechatMpAccountModal,
  WechatMpAccountsCard,
  WechatMpDefaultConfigCard,
  WechatMpIntroAlert,
} from './wechat-mp/WechatMpSettingsSections.js';
import {
  ChannelPluginBlockOverlay,
  isChannelPluginReady,
  type ChannelPluginGuardProps,
} from './shared/channelPluginGuard.js';

export function WechatMpSettingsPage({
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
  const [defaultForm] = Form.useForm<WechatMpBaseFormValues>();
  const [accountForm] = Form.useForm<WechatMpAccountFormValues>();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<WechatMpAccountRecord | null>(null);
  const { channel, defaultAccountId, defaultAccount, namedAccounts, loading, error, refresh } = useWechatMpChannel();
  const pluginReady = isChannelPluginReady({ pluginInstalled, pluginEnabled });

  const rawChannel = (channel?.raw || {}) as Record<string, unknown>;

  const defaultAccountOptions = useMemo(
    () => [
      { value: 'default', label: '默认根配置 (default)' },
      ...namedAccounts.map((account) => ({
        value: account.accountId,
        label: account.defaultSelected ? `${account.accountId} (当前默认)` : account.accountId,
      })),
    ],
    [namedAccounts],
  );

  useEffect(() => {
    defaultForm.setFieldsValue(getBaseFormValues(rawChannel, defaultAccountId, { pluginInstalled, pluginEnabled }));
  }, [defaultAccountId, defaultForm, pluginEnabled, pluginInstalled, rawChannel]);

  const syncChanged = async () => {
    await refresh();
    onChanged?.();
  };

  const openCreateAccount = () => {
    setEditingAccount(null);
    accountForm.resetFields();
    accountForm.setFieldsValue(getAccountFormValues(null));
    setModalOpen(true);
  };

  const openEditAccount = (account: WechatMpAccountRecord) => {
    setEditingAccount(account);
    accountForm.resetFields();
    accountForm.setFieldsValue(getAccountFormValues(account));
    setModalOpen(true);
  };

  const closeModal = () => {
    setModalOpen(false);
    setEditingAccount(null);
    accountForm.resetFields();
  };

  const handleDeleteChannel = async () => {
    try {
      await client.deleteWechatMpChannel();
      await syncChanged();
      message.success('公众号渠道配置已删除');
    } catch (reason) {
      message.error(reason instanceof Error ? reason.message : '删除渠道配置失败');
    }
  };

  const handleSaveDefault = async () => {
    try {
      const values = await defaultForm.validateFields();
      await client.saveWechatMpChannel(buildPayload(values, true));
      await syncChanged();
      message.success('公众号默认配置已保存');
    } catch (reason) {
      if (reason instanceof Error) {
        message.error(reason.message);
      }
    }
  };

  const handleDeleteAccount = async (accountId: string) => {
    try {
      await client.deleteWechatMpAccount(accountId);
      await syncChanged();
      message.success('公众号账号已删除');
    } catch (reason) {
      message.error(reason instanceof Error ? reason.message : '删除账号失败');
    }
  };

  const handleToggleAccountEnabled = async (accountId: string, enabled: boolean) => {
    try {
      await client.setWechatMpAccountEnabled(accountId, enabled);
      await syncChanged();
      message.success(enabled ? '公众号账号已启用' : '公众号账号已禁用');
    } catch (reason) {
      message.error(reason instanceof Error ? reason.message : '更新账号状态失败');
    }
  };

  const handleSaveAccount = async () => {
    try {
      const values = await accountForm.validateFields();
      const accountId = String(values.accountId || '').trim();
      await client.saveWechatMpAccount(accountId, buildPayload(values));
      await syncChanged();
      closeModal();
      message.success('公众号账号已保存');
    } catch (reason) {
      if (reason instanceof Error) {
        message.error(reason.message);
      }
    }
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <WechatMpIntroAlert />
      {error ? <Alert type="error" showIcon message={error} /> : null}

      <ChannelPluginBlockOverlay
        pluginInstalled={pluginInstalled}
        pluginEnabled={pluginEnabled}
        pluginName={pluginName}
        adminUrl={adminUrl}
        onOpenChannelPlugins={onOpenChannelPlugins}
        minHeight={520}
      >
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <WechatMpDefaultConfigCard
            defaultForm={defaultForm}
            loading={loading}
            defaultAccountId={defaultAccountId}
            defaultAccount={defaultAccount}
            defaultAccountOptions={defaultAccountOptions}
            pluginInstalled={pluginInstalled}
            pluginEnabled={pluginEnabled}
            pluginName={pluginName}
            adminUrl={adminUrl}
            onOpenChannelPlugins={onOpenChannelPlugins}
            onRefresh={() => void refresh()}
            onDelete={() => void handleDeleteChannel()}
            onSave={() => void handleSaveDefault()}
          />

          <WechatMpAccountsCard
            accounts={namedAccounts}
            loading={loading}
            onRefresh={() => void refresh()}
            onAddAccount={openCreateAccount}
            onEditAccount={openEditAccount}
            onDeleteAccount={(accountId) => void handleDeleteAccount(accountId)}
            onToggleEnabled={(accountId, enabled) => void handleToggleAccountEnabled(accountId, enabled)}
          />
        </Space>
      </ChannelPluginBlockOverlay>

      {pluginReady ? (
        <WechatMpAccountModal
          accountForm={accountForm}
          open={modalOpen}
          editingAccount={editingAccount}
          onCancel={closeModal}
          onSave={() => void handleSaveAccount()}
        />
      ) : null}
    </Space>
  );
}

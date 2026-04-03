import { App, Form, Space } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import type { ManagedWecomAccountRecord } from '@openclaw-web-panel/admin-contract';
import { useAdminClient } from '../../app/AdminClientContext.js';
import { useManagedWecomChannel } from '../../hooks/channels/useManagedWecomChannel.js';
import {
  buildPayload,
  DEFAULT_ACCOUNT_ID,
  getAccountFormValues,
  getDefaultFormValues,
  type WecomKfAccountFormValues,
  type WecomKfFormValues,
} from './wecom-kf/wecomKfFormUtils.js';
import {
  WecomKfAccountModal,
  WecomKfAccountsCard,
  WecomKfDefaultConfigCard,
  WecomKfIntroAlert,
} from './wecom-kf/WecomKfSettingsSections.js';
import {
  ChannelPluginBlockOverlay,
  isChannelPluginReady,
  type ChannelPluginGuardProps,
} from './shared/channelPluginGuard.js';

export function WecomKfSettingsPage({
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
  const [defaultForm] = Form.useForm<WecomKfFormValues>();
  const [accountForm] = Form.useForm<WecomKfAccountFormValues>();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<ManagedWecomAccountRecord | null>(null);
  const { channel, defaultAccountId, namedAccounts, loading, refresh } = useManagedWecomChannel('wecom-kf');
  const pluginReady = isChannelPluginReady({ pluginInstalled, pluginEnabled });

  const rawChannel = (channel?.raw || {}) as Record<string, unknown>;
  const defaultAccountOptions = useMemo(
    () => [
      { value: DEFAULT_ACCOUNT_ID, label: '默认配置 (default)' },
      ...namedAccounts.map((account) => ({
        value: account.accountId,
        label: `${account.accountId}${account.defaultSelected ? ' (当前默认)' : ''}`,
      })),
    ],
    [namedAccounts],
  );

  useEffect(() => {
    defaultForm.setFieldsValue(getDefaultFormValues(rawChannel, defaultAccountId, { pluginInstalled, pluginEnabled }));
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

  const openEditAccount = (account: ManagedWecomAccountRecord) => {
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
      await client.deleteManagedWecomChannel('wecom-kf');
      await syncChanged();
      message.success('企业微信客服配置已删除');
    } catch (error) {
      message.error(error instanceof Error ? error.message : '删除配置失败');
    }
  };

  const handleSaveDefault = async () => {
    try {
      const values = await defaultForm.validateFields();
      await client.saveManagedWecomChannel('wecom-kf', {
        ...buildPayload(values),
        defaultAccount: values.defaultAccount || DEFAULT_ACCOUNT_ID,
      });
      await syncChanged();
      message.success('企业微信客服默认配置已保存');
    } catch (error) {
      if (error instanceof Error) {
        message.error(error.message);
      }
    }
  };

  const handleDeleteAccount = async (accountId: string) => {
    try {
      await client.deleteManagedWecomAccount('wecom-kf', accountId);
      await syncChanged();
      message.success('企业微信客服账号已删除');
    } catch (error) {
      message.error(error instanceof Error ? error.message : '删除账号失败');
    }
  };

  const handleToggleEnabled = async (accountId: string, enabled: boolean) => {
    try {
      await client.setManagedWecomAccountEnabled('wecom-kf', accountId, enabled);
      await syncChanged();
      message.success(enabled ? '企业微信客服账号已启用' : '企业微信客服账号已禁用');
    } catch (error) {
      message.error(error instanceof Error ? error.message : '更新账号状态失败');
    }
  };

  const handleSaveAccount = async () => {
    try {
      const values = await accountForm.validateFields();
      const accountId = String(values.accountId || '').trim();
      await client.saveManagedWecomAccount('wecom-kf', accountId, buildPayload(values));
      await syncChanged();
      closeModal();
      message.success('企业微信客服账号已保存');
    } catch (error) {
      if (error instanceof Error) {
        message.error(error.message);
      }
    }
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <WecomKfIntroAlert />

      <ChannelPluginBlockOverlay
        pluginInstalled={pluginInstalled}
        pluginEnabled={pluginEnabled}
        pluginName={pluginName}
        adminUrl={adminUrl}
        onOpenChannelPlugins={onOpenChannelPlugins}
        minHeight={520}
      >
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <WecomKfDefaultConfigCard
            defaultForm={defaultForm}
            loading={loading}
            defaultAccountId={defaultAccountId}
            defaultAccountOptions={defaultAccountOptions}
            canSendActive={channel?.canSendActive}
            pluginInstalled={pluginInstalled}
            pluginEnabled={pluginEnabled}
            pluginName={pluginName}
            adminUrl={adminUrl}
            onOpenChannelPlugins={onOpenChannelPlugins}
            onRefresh={() => void refresh()}
            onDelete={() => void handleDeleteChannel()}
            onSave={() => void handleSaveDefault()}
          />

          <WecomKfAccountsCard
            accounts={namedAccounts}
            loading={loading}
            onRefresh={() => void refresh()}
            onAddAccount={openCreateAccount}
            onEditAccount={openEditAccount}
            onDeleteAccount={(accountId) => void handleDeleteAccount(accountId)}
            onToggleEnabled={(accountId, enabled) => void handleToggleEnabled(accountId, enabled)}
          />
        </Space>
      </ChannelPluginBlockOverlay>

      {pluginReady ? (
        <WecomKfAccountModal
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

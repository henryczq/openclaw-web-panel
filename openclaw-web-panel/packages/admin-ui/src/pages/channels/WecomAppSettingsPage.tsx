import { App, Space } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import type { ManagedWecomAccountRecord } from '@openclaw-web-panel/admin-contract';
import { useAdminClient } from '../../app/AdminClientContext.js';
import { useManagedWecomChannel } from '../../hooks/channels/useManagedWecomChannel.js';
import {
  buildPayload,
  DEFAULT_ACCOUNT_ID,
  getAccountFormValues,
  getDefaultFormValues,
  type WecomAppAccountFormValues,
  type WecomAppFormValues,
} from './wecom-app/wecomAppFormUtils.js';
import {
  WecomAppAccountModal,
  WecomAppAccountsCard,
  WecomAppDefaultConfigCard,
  WecomAppIntroAlert,
} from './wecom-app/WecomAppSettingsSections.js';
import { Form } from 'antd';
import {
  ChannelPluginBlockOverlay,
  isChannelPluginReady,
  type ChannelPluginGuardProps,
} from './shared/channelPluginGuard.js';

export function WecomAppSettingsPage({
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
  const [defaultForm] = Form.useForm<WecomAppFormValues>();
  const [accountForm] = Form.useForm<WecomAppAccountFormValues>();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<ManagedWecomAccountRecord | null>(null);
  const { channel, defaultAccountId, namedAccounts, loading, refresh } = useManagedWecomChannel('wecom-app');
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
      await client.deleteManagedWecomChannel('wecom-app');
      await syncChanged();
      message.success('企业微信应用配置已删除');
    } catch (error) {
      message.error(error instanceof Error ? error.message : '删除配置失败');
    }
  };

  const handleSaveDefault = async () => {
    try {
      const values = await defaultForm.validateFields();
      await client.saveManagedWecomChannel('wecom-app', {
        ...buildPayload(values),
        defaultAccount: values.defaultAccount || DEFAULT_ACCOUNT_ID,
      });
      await syncChanged();
      message.success('企业微信应用默认配置已保存');
    } catch (error) {
      if (error instanceof Error) {
        message.error(error.message);
      }
    }
  };

  const handleDeleteAccount = async (accountId: string) => {
    try {
      await client.deleteManagedWecomAccount('wecom-app', accountId);
      await syncChanged();
      message.success('企业微信应用账号已删除');
    } catch (error) {
      message.error(error instanceof Error ? error.message : '删除账号失败');
    }
  };

  const handleToggleEnabled = async (accountId: string, enabled: boolean) => {
    try {
      await client.setManagedWecomAccountEnabled('wecom-app', accountId, enabled);
      await syncChanged();
      message.success(enabled ? '企业微信应用账号已启用' : '企业微信应用账号已禁用');
    } catch (error) {
      message.error(error instanceof Error ? error.message : '更新账号状态失败');
    }
  };

  const handleSaveAccount = async () => {
    try {
      const values = await accountForm.validateFields();
      const accountId = String(values.accountId || '').trim();
      await client.saveManagedWecomAccount('wecom-app', accountId, buildPayload(values));
      await syncChanged();
      closeModal();
      message.success('企业微信应用账号已保存');
    } catch (error) {
      if (error instanceof Error) {
        message.error(error.message);
      }
    }
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <WecomAppIntroAlert />

      <ChannelPluginBlockOverlay
        pluginInstalled={pluginInstalled}
        pluginEnabled={pluginEnabled}
        pluginName={pluginName}
        adminUrl={adminUrl}
        onOpenChannelPlugins={onOpenChannelPlugins}
        minHeight={520}
      >
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <WecomAppDefaultConfigCard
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

          <WecomAppAccountsCard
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
        <WecomAppAccountModal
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

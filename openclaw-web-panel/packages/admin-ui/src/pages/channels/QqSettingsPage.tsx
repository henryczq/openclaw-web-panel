import { App, Form, Space } from 'antd';
import { useEffect, useState } from 'react';
import type { ManagedQqAccountRecord } from '@openclaw-web-panel/admin-contract';
import { useAdminClient } from '../../app/AdminClientContext.js';
import { useManagedQqChannel } from '../../hooks/channels/useManagedQqChannel.js';
import {
  buildClearDefaultPayload,
  buildPayload,
  getAccountFormValues,
  getFormValues,
  hasManagedQqValues,
  type QqAccountFormValues,
  type QqBaseFormValues,
} from './qq/qqFormUtils.js';
import { QqQuickSetupCard } from './qq/QqQuickSetupCard.js';
import {
  QqAccountModal,
  QqAccountsCard,
  QqDefaultConfigCard,
  QqFallbackAlert,
  QqIntroAlert,
} from './qq/QqSettingsSections.js';
import {
  ChannelPluginBlockOverlay,
  isChannelPluginReady,
  type ChannelPluginGuardProps,
} from './shared/channelPluginGuard.js';

export function QqSettingsPage({
  onChanged,
  pluginInstalled,
  pluginEnabled,
  pluginName,
  pluginPackageName,
  adminUrl,
  onOpenChannelPlugins,
}: {
  onChanged?: () => void;
  pluginPackageName?: string;
} & ChannelPluginGuardProps) {
  const client = useAdminClient();
  const { message } = App.useApp();
  const [defaultForm] = Form.useForm<QqBaseFormValues>();
  const [accountForm] = Form.useForm<QqAccountFormValues>();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<ManagedQqAccountRecord | null>(null);
  const { defaultAccount, namedAccounts, loading, refresh } = useManagedQqChannel();
  const pluginReady = isChannelPluginReady({ pluginInstalled, pluginEnabled });

  const defaultRaw = (defaultAccount?.raw || {}) as Record<string, unknown>;
  const showDefaultFallbackHint = !defaultAccount?.configured && namedAccounts.length > 0;
  const canClearDefault = hasManagedQqValues(defaultRaw);

  useEffect(() => {
    defaultForm.setFieldsValue(getFormValues(defaultRaw, { pluginInstalled, pluginEnabled }));
  }, [defaultForm, defaultRaw, pluginEnabled, pluginInstalled]);

  useEffect(() => {
    if (!modalOpen) {
      return;
    }

    accountForm.setFieldsValue(getAccountFormValues(editingAccount));
  }, [accountForm, editingAccount, modalOpen]);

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

  const openEditAccount = (account: ManagedQqAccountRecord) => {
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

  const handleClearDefault = async () => {
    try {
      await client.saveManagedQqChannel(buildClearDefaultPayload());
      await syncChanged();
      message.success('QQ 默认配置已清空');
    } catch (error) {
      message.error(error instanceof Error ? error.message : '清空默认配置失败');
    }
  };

  const handleDeleteChannel = async () => {
    try {
      await client.deleteManagedQqChannel();
      await syncChanged();
      message.success('QQ 渠道已删除');
    } catch (error) {
      message.error(error instanceof Error ? error.message : '删除 QQ 渠道失败');
    }
  };

  const handleSaveDefault = async () => {
    try {
      const values = await defaultForm.validateFields();
      await client.saveManagedQqChannel(buildPayload(values));
      await syncChanged();
      message.success('QQ 默认配置已保存');
    } catch (error) {
      if (error instanceof Error) {
        message.error(error.message);
      }
    }
  };

  const handleDeleteAccount = async (accountId: string) => {
    try {
      await client.deleteManagedQqAccount(accountId);
      await syncChanged();
      message.success('QQ 账号已删除');
    } catch (error) {
      message.error(error instanceof Error ? error.message : '删除 QQ 账号失败');
    }
  };

  const handleToggleEnabled = async (accountId: string, enabled: boolean) => {
    try {
      await client.setManagedQqAccountEnabled(accountId, enabled);
      await syncChanged();
      message.success(enabled ? 'QQ 账号已启用' : 'QQ 账号已禁用');
    } catch (error) {
      message.error(error instanceof Error ? error.message : '更新账号状态失败');
    }
  };

  const handleSaveAccount = async () => {
    try {
      const values = await accountForm.validateFields();
      const accountId = editingAccount ? editingAccount.accountId : String(values.accountId || '').trim();
      await client.saveManagedQqAccount(accountId, buildPayload(values));
      await syncChanged();
      closeModal();
      message.success('QQ 账号已保存');
    } catch (error) {
      if (error instanceof Error) {
        message.error(error.message);
      }
    }
  };

  const getCurrentDefaultFormValues = (): QqBaseFormValues => ({
    ...getFormValues(defaultRaw, { pluginInstalled, pluginEnabled }),
    ...defaultForm.getFieldsValue(),
  });

  const applyReadCredentials = async (
    options: { target: 'default' | 'named'; accountId?: string; robotIndex: number },
    credentials: { appId: string; clientSecret?: string },
  ) => {
    if (options.target === 'default') {
      const values: QqBaseFormValues = {
        ...getCurrentDefaultFormValues(),
        enabled: true,
        appId: credentials.appId,
        clientSecret: credentials.clientSecret || '',
      };
      await client.saveManagedQqChannel(buildPayload(values));
      return;
    }

    const accountId = String(options.accountId || '').trim();
    if (!accountId) {
      throw new Error('保存到多账号时必须提供账号 ID。');
    }

    const existingAccount = namedAccounts.find((account) => account.accountId === accountId) || null;
    const baseValues = getAccountFormValues(existingAccount);
    await client.saveManagedQqAccount(accountId, buildPayload({
      ...baseValues,
      accountId,
      enabled: true,
      appId: credentials.appId,
      clientSecret: credentials.clientSecret || '',
    }));
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <QqIntroAlert />
      {showDefaultFallbackHint ? <QqFallbackAlert /> : null}
      <QqQuickSetupCard
        pluginInstalled={pluginInstalled}
        pluginEnabled={pluginEnabled}
        pluginPackageName={pluginPackageName}
        adminUrl={adminUrl}
        onOpenChannelPlugins={onOpenChannelPlugins}
        defaultAccountConfigured={Boolean(defaultAccount?.configured)}
        namedAccounts={namedAccounts}
        applyReadCredentials={applyReadCredentials}
        onChanged={syncChanged}
      />

      <ChannelPluginBlockOverlay
        pluginInstalled={pluginInstalled}
        pluginEnabled={pluginEnabled}
        pluginName={pluginName}
        adminUrl={adminUrl}
        onOpenChannelPlugins={onOpenChannelPlugins}
        minHeight={520}
      >
        <Space direction="vertical" size={16} style={{ width: '100%' }}>
          <QqDefaultConfigCard
            defaultForm={defaultForm}
            loading={loading}
            canClearDefault={canClearDefault}
            pluginInstalled={pluginInstalled}
            pluginEnabled={pluginEnabled}
            pluginName={pluginName}
            adminUrl={adminUrl}
            onOpenChannelPlugins={onOpenChannelPlugins}
            onRefresh={() => void refresh()}
            onClearDefault={() => void handleClearDefault()}
            onDeleteChannel={() => void handleDeleteChannel()}
            onSave={() => void handleSaveDefault()}
          />

          <QqAccountsCard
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
        <QqAccountModal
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

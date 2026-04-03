import { App, Alert, Form, Space } from 'antd';
import { useEffect, useMemo, useState } from 'react';
import type { ManagedDingtalkAccountRecord } from '@openclaw-web-panel/admin-contract';
import { useAdminClient } from '../../app/AdminClientContext.js';
import { useManagedDingtalkChannel } from '../../hooks/channels/useManagedDingtalkChannel.js';
import {
  buildPayload,
  getAccountFormValues,
  getBaseFormValues,
  isStructuredSecret,
  type DingtalkAccountFormValues,
  type DingtalkBaseFormValues,
} from './dingtalk/dingtalkFormUtils.js';
import { DingtalkQuickSetupCard } from './dingtalk/DingtalkQuickSetupCard.js';
import {
  DingtalkAccountModal,
  DingtalkAccountsCard,
  DingtalkDefaultConfigCard,
  DingtalkIntroAlert,
} from './dingtalk/DingtalkSettingsSections.js';
import {
  ChannelPluginBlockOverlay,
  isChannelPluginReady,
  type ChannelPluginGuardProps,
} from './shared/channelPluginGuard.js';

export function DingtalkSettingsPage({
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
  const [defaultForm] = Form.useForm<DingtalkBaseFormValues>();
  const [accountForm] = Form.useForm<DingtalkAccountFormValues>();
  const [modalOpen, setModalOpen] = useState(false);
  const [editingAccount, setEditingAccount] = useState<ManagedDingtalkAccountRecord | null>(null);
  const { channel, accounts, defaultAccountId, loading, error, refresh } = useManagedDingtalkChannel();
  const pluginReady = isChannelPluginReady({ pluginInstalled, pluginEnabled });

  const rawChannel = (channel?.raw || {}) as Record<string, unknown>;
  const hasStructuredDefaultSecret = isStructuredSecret(rawChannel.clientSecret);

  const defaultAccountOptions = useMemo(
    () =>
      accounts.map((account) => ({
        value: account.accountId,
        label: account.defaultSelected ? `${account.accountId} (当前默认)` : account.accountId,
      })),
    [accounts],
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

  const openEditAccount = (account: ManagedDingtalkAccountRecord) => {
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
      await client.deleteManagedDingtalkChannel();
      await syncChanged();
      message.success('钉钉渠道配置已删除');
    } catch (reason) {
      message.error(reason instanceof Error ? reason.message : '删除渠道配置失败');
    }
  };

  const handleSaveDefault = async () => {
    try {
      const values = await defaultForm.validateFields();
      await client.saveManagedDingtalkChannel(
        buildPayload(values, {
          preserveStructuredClientSecret: hasStructuredDefaultSecret,
          includeDefaultAccount: true,
        }),
      );
      await syncChanged();
      message.success('钉钉默认配置已保存');
    } catch (reason) {
      if (reason instanceof Error) {
        message.error(reason.message);
      }
    }
  };

  const handleDeleteAccount = async (accountId: string) => {
    try {
      await client.deleteManagedDingtalkAccount(accountId);
      await syncChanged();
      message.success('钉钉账号已删除');
    } catch (reason) {
      message.error(reason instanceof Error ? reason.message : '删除账号失败');
    }
  };

  const handleToggleAccountEnabled = async (accountId: string, enabled: boolean) => {
    try {
      await client.setManagedDingtalkAccountEnabled(accountId, enabled);
      await syncChanged();
      message.success(enabled ? '钉钉账号已启用' : '钉钉账号已禁用');
    } catch (reason) {
      message.error(reason instanceof Error ? reason.message : '更新账号状态失败');
    }
  };

  const handleSaveAccount = async () => {
    try {
      const values = await accountForm.validateFields();
      const accountId = String(values.accountId || '').trim();
      await client.saveManagedDingtalkAccount(
        accountId,
        buildPayload(values, {
          includeName: true,
          preserveStructuredClientSecret: isStructuredSecret(editingAccount?.effective.clientSecret),
        }),
      );
      await syncChanged();
      closeModal();
      message.success('钉钉账号已保存');
    } catch (reason) {
      if (reason instanceof Error) {
        message.error(reason.message);
      }
    }
  };

  const getCurrentDefaultFormValues = (): DingtalkBaseFormValues => ({
    ...getBaseFormValues(rawChannel, defaultAccountId, { pluginInstalled, pluginEnabled }),
    ...defaultForm.getFieldsValue(),
  });

  const applyCreateCredentials = async (
    options: { target: 'default' | 'named'; accountId?: string },
    credentials: { clientId: string; clientSecret: string },
  ) => {
    if (options.target === 'default') {
      const values: DingtalkBaseFormValues = {
        ...getCurrentDefaultFormValues(),
        enabled: true,
        clientId: credentials.clientId,
        clientSecret: credentials.clientSecret,
      };
      await client.saveManagedDingtalkChannel(
        buildPayload(values, {
          includeDefaultAccount: true,
        }),
      );
      return;
    }

    const accountId = String(options.accountId || '').trim();
    if (!accountId) {
      throw new Error('保存到多账号时必须提供账号 ID。');
    }

    const existingAccount = accounts.find((account) => account.accountId === accountId) || null;
    const values: DingtalkAccountFormValues = {
      ...getAccountFormValues(existingAccount),
      accountId,
      enabled: true,
      clientId: credentials.clientId,
      clientSecret: credentials.clientSecret,
    };
    await client.saveManagedDingtalkAccount(
      accountId,
      buildPayload(values, {
        includeName: true,
      }),
    );
  };

  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <DingtalkIntroAlert />
      {error ? <Alert type="error" showIcon message={error} /> : null}

      <DingtalkQuickSetupCard
        pluginInstalled={pluginInstalled}
        pluginEnabled={pluginEnabled}
        pluginPackageName={pluginPackageName}
        adminUrl={adminUrl}
        onOpenChannelPlugins={onOpenChannelPlugins}
        namedAccounts={accounts}
        applyCreateCredentials={applyCreateCredentials}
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
          <DingtalkDefaultConfigCard
            defaultForm={defaultForm}
            loading={loading}
            accounts={accounts}
            defaultAccountId={defaultAccountId}
            defaultAccountOptions={defaultAccountOptions}
            hasStructuredDefaultSecret={hasStructuredDefaultSecret}
            pluginInstalled={pluginInstalled}
            pluginEnabled={pluginEnabled}
            pluginName={pluginName}
            adminUrl={adminUrl}
            onOpenChannelPlugins={onOpenChannelPlugins}
            onRefresh={() => void refresh()}
            onDelete={() => void handleDeleteChannel()}
            onSave={() => void handleSaveDefault()}
          />

          <DingtalkAccountsCard
            accounts={accounts}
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
        <DingtalkAccountModal
          accountForm={accountForm}
          open={modalOpen}
          editingAccount={editingAccount}
          onCancel={closeModal}
          onSave={() => void handleSaveAccount()}
          hasStructuredClientSecret={isStructuredSecret(editingAccount?.effective.clientSecret)}
        />
      ) : null}
    </Space>
  );
}

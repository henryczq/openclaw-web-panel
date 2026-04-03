import { useCallback, useMemo, useState } from 'react';
import { App, Form, Space } from 'antd';
import type { AiConfigSnapshot, RouteWorkspaceState } from '@openclaw-web-panel/admin-contract';
import { useAdminClient } from '../../app/AdminClientContext.js';
import { PEER_META } from './constants.js';
import { createAgentColumns, createDefaultColumns, createSpecialColumns } from './columns.js';
import { RouteWorkspaceAgentModal } from './RouteWorkspaceAgentModal.js';
import { RouteWorkspaceAgentsCard } from './RouteWorkspaceAgentsCard.js';
import { RouteWorkspaceDefaultBindingsCard } from './RouteWorkspaceDefaultBindingsCard.js';
import { RouteWorkspaceFilterCard } from './RouteWorkspaceFilterCard.js';
import { RouteWorkspaceIntroAlert } from './RouteWorkspaceIntroAlert.js';
import { RouteWorkspaceRouteModal } from './RouteWorkspaceRouteModal.js';
import { RouteWorkspaceSpecialBindingsCard } from './RouteWorkspaceSpecialBindingsCard.js';
import type {
  AgentFormValues,
  RouteAccountSelection,
  RouteFormValues,
  RouteWorkspaceAgent,
  RouteWorkspaceBinding,
  RuleKind,
  WorkspaceSource,
} from './types.js';

import {
  decodeAccountSelection,
  getAccountSelection,
  getAgentLabel,
  getAgentModelFallbacksEditValue,
  getAgentModelPrimaryEditValue,
  getAgentWorkspaceEditValue,
  getPeerKind,
  getRuleKind,
  normalizeAgentModelFallbacksForSave,
  normalizeAgentModelPrimaryForSave,
  normalizeTagValues,
  normalizeAgentWorkspaceForSave,
  normalizeChannelId,
} from './utils.js';

const DEFAULT_AGENT_WORKSPACE = '~/.openclaw/workspace';

export function RouteWorkspacePanel({
  state,
  aiSnapshot,
  loading,
  onChanged,
}: {
  state: RouteWorkspaceState;
  aiSnapshot: AiConfigSnapshot | null;
  loading: boolean;
  onChanged: () => Promise<void>;
}) {
  const client = useAdminClient();
  const { message } = App.useApp();
  const [routeForm] = Form.useForm<RouteFormValues>();
  const [agentForm] = Form.useForm<AgentFormValues>();
  const [savingRoute, setSavingRoute] = useState(false);
  const [savingAgent, setSavingAgent] = useState(false);
  const [channelFilter, setChannelFilter] = useState('all');
  const [routeModalOpen, setRouteModalOpen] = useState(false);
  const [agentModalOpen, setAgentModalOpen] = useState(false);
  const [editingBinding, setEditingBinding] = useState<RouteWorkspaceBinding | null>(null);
  const [editingAgent, setEditingAgent] = useState<RouteWorkspaceAgent | null>(null);
  const [draftRuleKind, setDraftRuleKind] = useState<RuleKind>('account');

  const watchedRuleKind = Form.useWatch('ruleKind', routeForm);
  const watchedChannelId = Form.useWatch('channelId', routeForm);
  const watchedAccountSelection = Form.useWatch('accountSelection', routeForm);
  const watchedAccountId = Form.useWatch('accountId', routeForm);
  const watchedPeerId = Form.useWatch('peerId', routeForm);
  const watchedAgentId = Form.useWatch('agentId', routeForm);

  const currentRuleKind = watchedRuleKind || draftRuleKind;
  const currentPeerKind = getPeerKind(currentRuleKind);

  const getKnownAccountLabel = useCallback(
    (channelId: string, accountId: string) =>
      (state.accountsByChannel[normalizeChannelId(channelId)] || []).find((item) => item.accountId === accountId)?.label,
    [state.accountsByChannel],
  );

  const selectedAgent = useMemo(() => {
    const fromList = state.agents.find((item) => item.agentId === watchedAgentId);
    if (fromList) {
      return fromList;
    }
    if (editingBinding && watchedAgentId === editingBinding.agentId) {
      return {
        agentId: editingBinding.agentId,
        name: editingBinding.agentName,
        isDefault: !!editingBinding.isDefaultAgent,
        exists: !!editingBinding.agentExists,
        workspace: editingBinding.workspace,
        effectiveWorkspace: editingBinding.effectiveWorkspace,
        workspaceSource: editingBinding.workspaceSource,
      };
    }
    if (!watchedAgentId) {
      return null;
    }
    return {
      agentId: watchedAgentId,
      name: '',
      isDefault: false,
      exists: false,
      workspace: '',
      effectiveWorkspace: '',
      workspaceSource: 'runtime' as WorkspaceSource,
    };
  }, [editingBinding, state.agents, watchedAgentId]);

  const filteredBindings = useMemo(
    () => (channelFilter === 'all' ? state.bindings : state.bindings.filter((item) => item.channelId === channelFilter)),
    [channelFilter, state.bindings],
  );
  const defaultBindings = useMemo(() => filteredBindings.filter((item) => !item.peer), [filteredBindings]);
  const specialBindings = useMemo(() => filteredBindings.filter((item) => Boolean(item.peer)), [filteredBindings]);

  const availableNamedAccounts = useMemo(() => {
    const channelId = normalizeChannelId(watchedChannelId);
    return channelId ? state.accountsByChannel[channelId] || [] : [];
  }, [state.accountsByChannel, watchedChannelId]);

  const accountOptions = useMemo(() => {
    const options: Array<{ value: RouteAccountSelection; label: string }> = [
      { value: 'default', label: '默认账号 (default)' },
      ...availableNamedAccounts.map((item) => ({
        value: `named:${item.accountId}` as RouteAccountSelection,
        label: item.label,
      })),
      { value: 'any', label: '全部账号 (*)' },
      { value: 'custom', label: '手动输入账号 ID' },
    ];
    if (
      typeof watchedAccountSelection === 'string' &&
      watchedAccountSelection.startsWith('named:') &&
      !options.some((item) => item.value === watchedAccountSelection)
    ) {
      const accountId = watchedAccountSelection.slice('named:'.length);
      options.splice(1, 0, {
        value: watchedAccountSelection,
        label: `当前规则中的账号 (${accountId})`,
      });
    }
    return options;
  }, [availableNamedAccounts, watchedAccountSelection]);

  const agentOptions = useMemo(() => {
    const options = state.agents.map((item) => ({
      value: item.agentId,
      label: item.name ? `${item.name} (${item.agentId})` : item.agentId,
    }));
    if (watchedAgentId && !options.some((item) => item.value === watchedAgentId)) {
      options.unshift({ value: watchedAgentId, label: `当前规则中的代理（${watchedAgentId}）` });
    }
    return options;
  }, [state.agents, watchedAgentId]);

  const modelOptions = useMemo(() => {
    const options = (aiSnapshot?.models || []).map((item) => ({
      value: item.fullName,
      label: item.isDefault ? `${item.name} (${item.fullName}) [默认]` : `${item.name} (${item.fullName})`,
    }));
    const seen = new Set(options.map((item) => item.value));
    const ensureOption = (value?: string) => {
      const trimmed = typeof value === 'string' ? value.trim() : '';
      if (!trimmed || seen.has(trimmed)) {
        return;
      }
      seen.add(trimmed);
      options.unshift({ value: trimmed, label: `${trimmed}（当前配置）` });
    };

    ensureOption(editingAgent?.effectiveModelPrimary);
    for (const fallback of editingAgent?.effectiveModelFallbacks || []) {
      ensureOption(fallback);
    }

    return options;
  }, [aiSnapshot?.models, editingAgent?.effectiveModelFallbacks, editingAgent?.effectiveModelPrimary]);

  const draftAccount = useMemo(
    () => decodeAccountSelection(watchedAccountSelection, watchedAccountId),
    [watchedAccountId, watchedAccountSelection],
  );

  const routePreview = useMemo(() => {
    const channelText = watchedChannelId || '未选择渠道';
    const accountText =
      draftAccount.accountMode === 'any'
        ? '全部账号 (*)'
        : draftAccount.accountMode === 'default'
          ? '默认账号 (default)'
          : getKnownAccountLabel(watchedChannelId || '', draftAccount.accountId || '') ||
            `${draftAccount.accountId || '未填写'} 账号`;
    const peerText = currentPeerKind
      ? `${PEER_META[currentPeerKind].label} ${watchedPeerId?.trim() || '待填写 ID'}`
      : '全部消息';
    const agentText = getAgentLabel(watchedAgentId, selectedAgent?.name);
    return currentPeerKind
      ? `${channelText} / ${accountText} / ${peerText} 命中后进入 ${agentText}`
      : `${channelText} / ${accountText} 默认进入 ${agentText}`;
  }, [
    currentPeerKind,
    draftAccount.accountId,
    draftAccount.accountMode,
    getKnownAccountLabel,
    selectedAgent?.name,
    watchedAgentId,
    watchedChannelId,
    watchedPeerId,
  ]);

  const populateRouteForm = useCallback(
    (binding: RouteWorkspaceBinding | null) => {
      if (!binding) {
        routeForm.resetFields();
        routeForm.setFieldsValue({
          ruleKind: draftRuleKind,
          channelId: state.channels[0] || '',
          accountSelection: 'default',
          accountId: '',
          peerId: '',
          agentId: state.agents[0]?.agentId || '',
        });
        return;
      }
      const selection = getAccountSelection(binding);
      const needsCustom =
        selection.startsWith('named:') &&
        !((state.accountsByChannel[normalizeChannelId(binding.channelId)] || []).some(
          (item) => item.accountId === binding.accountId,
        ));
      routeForm.resetFields();
      routeForm.setFieldsValue({
        ruleKind: getRuleKind(binding),
        channelId: binding.channelId,
        accountSelection: needsCustom ? 'custom' : selection,
        accountId: binding.accountMode === 'named' ? binding.accountId : '',
        peerId: binding.peer?.id || '',
        agentId: binding.agentId,
      });
    },
    [draftRuleKind, routeForm, state.accountsByChannel, state.agents, state.channels],
  );

  const populateAgentForm = useCallback(
    (agent: RouteWorkspaceAgent | null) => {
      agentForm.resetFields();
      agentForm.setFieldsValue({
        agentId: agent?.agentId || '',
        name: agent?.name || '',
        workspace: agent ? getAgentWorkspaceEditValue(agent) : DEFAULT_AGENT_WORKSPACE,
        modelPrimary: getAgentModelPrimaryEditValue(agent),
        modelFallbacks: getAgentModelFallbacksEditValue(agent),
        delegationEnabled: agent?.delegationEnabled ?? false,
        allowedSubagentIds: agent?.allowedSubagentIds || [],
      });
    },
    [agentForm],
  );

  const openAddAgent = useCallback(() => {
    setEditingAgent(null);
    setAgentModalOpen(true);
  }, []);

  const openEditAgent = useCallback((agent: RouteWorkspaceAgent) => {
    setEditingAgent(agent);
    setAgentModalOpen(true);
  }, []);

  const openAddRoute = useCallback(
    (ruleKind: RuleKind) => {
      if (state.agents.length === 0) {
        message.warning('请先新增代理，再配置路由规则');
        openAddAgent();
        return;
      }
      setDraftRuleKind(ruleKind);
      setEditingBinding(null);
      setRouteModalOpen(true);
    },
    [message, openAddAgent, state.agents.length],
  );

  const openEditRoute = useCallback((binding: RouteWorkspaceBinding) => {
    setDraftRuleKind(getRuleKind(binding));
    setEditingBinding(binding);
    setRouteModalOpen(true);
  }, []);

  const closeRouteModal = useCallback(() => {
    setRouteModalOpen(false);
    setEditingBinding(null);
    setDraftRuleKind('account');
    routeForm.resetFields();
  }, [routeForm]);

  const closeAgentModal = useCallback(() => {
    setAgentModalOpen(false);
    setEditingAgent(null);
    agentForm.resetFields();
  }, [agentForm]);

  const saveAgent = useCallback(async () => {
    try {
      const values = await agentForm.validateFields();
      setSavingAgent(true);
      await client.saveRouteWorkspaceAgent({
        agentId: String(values.agentId || '').trim(),
        name: typeof values.name === 'string' ? values.name.trim() : '',
        workspace: normalizeAgentWorkspaceForSave(editingAgent, values.workspace),
        modelPrimary: normalizeAgentModelPrimaryForSave(editingAgent, values.modelPrimary),
        modelFallbacks: normalizeAgentModelFallbacksForSave(editingAgent, values.modelFallbacks),
        delegationEnabled: values.delegationEnabled === true,
        allowedSubagentIds: normalizeTagValues(values.allowedSubagentIds),
      });
      message.success(editingAgent ? '代理已更新' : '代理已创建');
      closeAgentModal();
      await onChanged();
    } catch (error) {
      if (error instanceof Error && error.message) {
        message.error(error.message);
      }
    } finally {
      setSavingAgent(false);
    }
  }, [agentForm, client, closeAgentModal, editingAgent, message, onChanged]);

  const saveRoute = useCallback(async () => {
    try {
      const values = await routeForm.validateFields();
      const account = decodeAccountSelection(values.accountSelection, values.accountId);
      const peerKind = getPeerKind(values.ruleKind);
      setSavingRoute(true);
      await client.saveRouteWorkspaceBinding({
        bindingId: editingBinding?.bindingId,
        channelId: String(values.channelId || '').trim(),
        accountMode: account.accountMode,
        accountId: account.accountMode === 'named' ? account.accountId : undefined,
        peerKind,
        peerId: peerKind ? String(values.peerId || '').trim() : undefined,
        agentId: String(values.agentId || '').trim(),
      });
      message.success(editingBinding ? '路由规则已更新' : '路由规则已创建');
      closeRouteModal();
      await onChanged();
    } catch (error) {
      if (error instanceof Error && error.message) {
        message.error(error.message);
      }
    } finally {
      setSavingRoute(false);
    }
  }, [client, closeRouteModal, editingBinding, message, onChanged, routeForm]);

  const deleteBinding = useCallback(
    async (bindingId: string) => {
      try {
        await client.deleteRouteWorkspaceBinding(bindingId);
        message.success('路由规则已删除');
        await onChanged();
      } catch (error) {
        message.error(error instanceof Error ? error.message : '删除路由规则失败');
      }
    },
    [client, message, onChanged],
  );

  const agentColumns = useMemo(() => createAgentColumns({ onEdit: openEditAgent }), [openEditAgent]);
  const defaultColumns = useMemo(
    () =>
      createDefaultColumns({
        getKnownAccountLabel,
        onDelete: (bindingId) => {
          void deleteBinding(bindingId);
        },
        onEdit: openEditRoute,
      }),
    [deleteBinding, getKnownAccountLabel, openEditRoute],
  );
  const specialColumns = useMemo(
    () =>
      createSpecialColumns({
        getKnownAccountLabel,
        onDelete: (bindingId) => {
          void deleteBinding(bindingId);
        },
        onEdit: openEditRoute,
      }),
    [deleteBinding, getKnownAccountLabel, openEditRoute],
  );

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <RouteWorkspaceIntroAlert defaultAgentId={state.defaultAgentId} defaultWorkspace={state.defaultWorkspace} />

      <RouteWorkspaceAgentsCard
        agents={state.agents}
        loading={loading}
        onRefresh={() => {
          void onChanged();
        }}
        onAddAgent={openAddAgent}
        columns={agentColumns}
      />

      <RouteWorkspaceFilterCard
        channelFilter={channelFilter}
        onChannelFilterChange={setChannelFilter}
        channels={state.channels}
        onRefresh={() => {
          void onChanged();
        }}
        loading={loading}
      />

      <RouteWorkspaceDefaultBindingsCard
        bindings={defaultBindings}
        loading={loading}
        columns={defaultColumns}
        onAddRoute={() => openAddRoute('account')}
      />

      <RouteWorkspaceSpecialBindingsCard
        bindings={specialBindings}
        loading={loading}
        columns={specialColumns}
        onAddRoute={() => openAddRoute('direct')}
      />

      <RouteWorkspaceRouteModal
        editingBinding={editingBinding}
        currentRuleKind={currentRuleKind}
        routeModalOpen={routeModalOpen}
        onSave={() => {
          void saveRoute();
        }}
        onCancel={closeRouteModal}
        populateRouteForm={populateRouteForm}
        savingRoute={savingRoute}
        routeForm={routeForm}
        stateChannels={state.channels}
        accountOptions={accountOptions}
        agentOptions={agentOptions}
        watchedAccountSelection={watchedAccountSelection}
        selectedAgent={selectedAgent}
        routePreview={routePreview}
        currentPeerKind={currentPeerKind}
        draftAccountMode={draftAccount.accountMode}
      />

      <RouteWorkspaceAgentModal
        editingAgent={editingAgent}
        agentModalOpen={agentModalOpen}
        onSave={() => {
          void saveAgent();
        }}
        onCancel={closeAgentModal}
        populateAgentForm={populateAgentForm}
        savingAgent={savingAgent}
        agentForm={agentForm}
        agentOptions={agentOptions.filter((item) => item.value !== (editingAgent?.agentId || ''))}
        modelOptions={modelOptions}
      />
    </Space>
  );
}

import { useCallback, useEffect, useMemo, useState } from 'react';
import { App, Form, Space } from 'antd';
import type { RouteWorkspaceState } from '@openclaw-web-panel/admin-contract';
import { useAdminClient } from '../../app/AdminClientContext.js';
import { AgentToAgentBatchCard } from './AgentToAgentBatchCard.js';
import { AgentToAgentBatchModal } from './AgentToAgentBatchModal.js';
import { AgentToAgentLinkModal } from './AgentToAgentLinkModal.js';
import { AgentToAgentTargetsCard } from './AgentToAgentTargetsCard.js';
import { RouteWorkspaceAgentModal } from './RouteWorkspaceAgentModal.js';
import { RouteWorkspaceCollaborationCard } from './RouteWorkspaceCollaborationCard.js';
import type {
  AgentToAgentBatchFormValues,
  AgentToAgentLinkFormValues,
  AgentFormValues,
  CollaborationFormValues,
  RouteWorkspaceAgent,
} from './types.js';
import {
  buildAgentToAgentLinks,
  getAgentWorkspaceEditValue,
  normalizeAgentWorkspaceForSave,
  normalizeTagValues,
} from './utils.js';

function toAgentOption(agent: RouteWorkspaceAgent) {
  return {
    value: agent.agentId,
    label: agent.name ? `${agent.name} (${agent.agentId})` : agent.agentId,
  };
}

export function AgentToAgentPanel({
  state,
  loading,
  onChanged,
}: {
  state: RouteWorkspaceState;
  loading: boolean;
  onChanged: () => Promise<void>;
}) {
  const client = useAdminClient();
  const { message } = App.useApp();
  const [collaborationForm] = Form.useForm<CollaborationFormValues>();
  const [linkForm] = Form.useForm<AgentToAgentLinkFormValues>();
  const [batchForm] = Form.useForm<AgentToAgentBatchFormValues>();
  const [agentForm] = Form.useForm<AgentFormValues>();
  const [savingCollaboration, setSavingCollaboration] = useState(false);
  const [savingLink, setSavingLink] = useState(false);
  const [savingBatch, setSavingBatch] = useState(false);
  const [savingAgent, setSavingAgent] = useState(false);
  const [linkModalOpen, setLinkModalOpen] = useState(false);
  const [batchModalOpen, setBatchModalOpen] = useState(false);
  const [agentModalOpen, setAgentModalOpen] = useState(false);
  const [editingSourceAgent, setEditingSourceAgent] = useState<RouteWorkspaceAgent | null>(null);
  const [editingAgent, setEditingAgent] = useState<RouteWorkspaceAgent | null>(null);
  const watchedSourceAgentId = Form.useWatch('sourceAgentId', linkForm);

  const agentOptions = useMemo(() => state.agents.map(toAgentOption), [state.agents]);
  const links = useMemo(
    () =>
      buildAgentToAgentLinks({
        agents: state.agents,
        collaborationEnabled: state.collaboration.enabled,
        sessionsVisibility: state.collaboration.sessionsVisibility,
        allowPatterns: state.collaboration.allowPatterns,
      }),
    [state.agents, state.collaboration],
  );

  const findAgent = useCallback(
    (agentId: string) => state.agents.find((agent) => agent.agentId === agentId) || null,
    [state.agents],
  );

  useEffect(() => {
    collaborationForm.setFieldsValue({
      enabled: state.collaboration.enabled,
      allowPatterns: state.collaboration.allowPatterns,
      sessionsVisibility: state.collaboration.sessionsVisibility,
    });
  }, [collaborationForm, state.collaboration]);

  const saveAgentWithLinks = useCallback(
    async (agent: RouteWorkspaceAgent, nextAllowedSubagentIds: string[], forceDelegationEnabled?: boolean) => {
      await client.saveRouteWorkspaceAgent({
        agentId: agent.agentId,
        name: agent.name,
        workspace: agent.workspace,
        delegationEnabled: forceDelegationEnabled ?? agent.delegationEnabled,
        allowedSubagentIds: nextAllowedSubagentIds,
      });
    },
    [client],
  );

  const populateAgentForm = useCallback(
    (agent: RouteWorkspaceAgent | null) => {
      agentForm.resetFields();
      agentForm.setFieldsValue({
        agentId: agent?.agentId || '',
        name: agent?.name || '',
        workspace: agent ? getAgentWorkspaceEditValue(agent) : '~/.openclaw/workspace',
        delegationEnabled: agent?.delegationEnabled ?? false,
        allowedSubagentIds: agent?.allowedSubagentIds || [],
      });
    },
    [agentForm],
  );

  const openAddLink = useCallback(() => {
    linkForm.resetFields();
    linkForm.setFieldsValue({
      sourceAgentId: state.agents[0]?.agentId || '',
      targetAgentId: state.agents[1]?.agentId || '',
    });
    setLinkModalOpen(true);
  }, [linkForm, state.agents]);

  const closeLinkModal = useCallback(() => {
    setLinkModalOpen(false);
    linkForm.resetFields();
  }, [linkForm]);

  const openBatchEdit = useCallback((agent: RouteWorkspaceAgent) => {
    setEditingSourceAgent(agent);
    batchForm.resetFields();
    batchForm.setFieldsValue({
      sourceAgentId: agent.agentId,
      delegationEnabled: agent.delegationEnabled,
      allowedSubagentIds: agent.allowedSubagentIds,
    });
    setBatchModalOpen(true);
  }, [batchForm]);

  const closeBatchModal = useCallback(() => {
    setEditingSourceAgent(null);
    setBatchModalOpen(false);
    batchForm.resetFields();
  }, [batchForm]);

  const openAddAgent = useCallback(() => {
    setEditingAgent(null);
    setAgentModalOpen(true);
  }, []);

  const closeAgentModal = useCallback(() => {
    setEditingAgent(null);
    setAgentModalOpen(false);
    agentForm.resetFields();
  }, [agentForm]);

  const saveCollaboration = useCallback(async () => {
    try {
      const values = await collaborationForm.validateFields();
      setSavingCollaboration(true);
      await client.saveRouteWorkspaceCollaboration({
        enabled: values.enabled === true,
        allowPatterns: normalizeTagValues(values.allowPatterns),
        sessionsVisibility: values.sessionsVisibility,
      });
      message.success('跨代理通信配置已更新');
      await onChanged();
    } catch (error) {
      if (error instanceof Error && error.message) {
        message.error(error.message);
      }
    } finally {
      setSavingCollaboration(false);
    }
  }, [client, collaborationForm, message, onChanged]);

  const saveLink = useCallback(async () => {
    try {
      const values = await linkForm.validateFields();
      const sourceAgentId = String(values.sourceAgentId || '').trim();
      const targetAgentId = String(values.targetAgentId || '').trim();

      if (!sourceAgentId || !targetAgentId) {
        message.error('主代理和子代理都不能为空');
        return;
      }

      if (sourceAgentId === targetAgentId) {
        message.error('主代理和子代理不能是同一个 agent');
        return;
      }

      const nextSource = findAgent(sourceAgentId);
      if (!nextSource) {
        message.error(`未找到主代理 ${sourceAgentId}`);
        return;
      }

      setSavingLink(true);
      const nextAllowed = normalizeTagValues([...nextSource.allowedSubagentIds, targetAgentId]);
      await saveAgentWithLinks(nextSource, nextAllowed, true);

      message.success('跨代理通信已创建');
      closeLinkModal();
      await onChanged();
    } catch (error) {
      if (error instanceof Error && error.message) {
        message.error(error.message);
      }
    } finally {
      setSavingLink(false);
    }
  }, [closeLinkModal, findAgent, linkForm, message, onChanged, saveAgentWithLinks]);

  const saveBatch = useCallback(async () => {
    try {
      const values = await batchForm.validateFields();
      const sourceAgentId = String(values.sourceAgentId || '').trim();
      const sourceAgent = findAgent(sourceAgentId);
      if (!sourceAgent) {
        message.error(`未找到主代理 ${sourceAgentId}`);
        return;
      }

      setSavingBatch(true);
      await saveAgentWithLinks(
        sourceAgent,
        normalizeTagValues(values.allowedSubagentIds),
        values.delegationEnabled === true,
      );
      message.success('主代理的跨代理通信已更新');
      closeBatchModal();
      await onChanged();
    } catch (error) {
      if (error instanceof Error && error.message) {
        message.error(error.message);
      }
    } finally {
      setSavingBatch(false);
    }
  }, [batchForm, closeBatchModal, findAgent, message, onChanged, saveAgentWithLinks]);

  const saveAgent = useCallback(async () => {
    try {
      const values = await agentForm.validateFields();
      setSavingAgent(true);
      await client.saveRouteWorkspaceAgent({
        agentId: String(values.agentId || '').trim(),
        name: typeof values.name === 'string' ? values.name.trim() : '',
        workspace: normalizeAgentWorkspaceForSave(editingAgent, values.workspace),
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

  const targetOptions = useMemo(() => {
    const currentSourceId = String(watchedSourceAgentId || '').trim();
    return agentOptions.filter((option) => option.value !== currentSourceId);
  }, [agentOptions, watchedSourceAgentId]);

  const batchTargetOptions = useMemo(() => {
    const currentSourceId = editingSourceAgent?.agentId || '';
    return agentOptions.filter((option) => option.value !== currentSourceId);
  }, [agentOptions, editingSourceAgent?.agentId]);

  const sourceAgents = useMemo(
    () => state.agents.filter((agent) => agent.allowedSubagentIds.length > 0),
    [state.agents],
  );

  const targetRows = useMemo(() => {
    const grouped = new Map<string, {
      targetAgentId: string;
      targetAgentName: string;
      sourceAgents: Array<{
        sourceAgentId: string;
        sourceAgentName: string;
        collaborationReady: boolean;
      }>;
    }>();

    for (const link of links) {
      const current = grouped.get(link.targetAgentId) || {
        targetAgentId: link.targetAgentId,
        targetAgentName: link.targetAgentName,
        sourceAgents: [],
      };
      current.sourceAgents.push({
        sourceAgentId: link.sourceAgentId,
        sourceAgentName: link.sourceAgentName,
        collaborationReady: link.collaborationReady,
      });
      grouped.set(link.targetAgentId, current);
    }

    return Array.from(grouped.values()).sort((left, right) => left.targetAgentId.localeCompare(right.targetAgentId));
  }, [links]);

  return (
    <Space direction="vertical" size="large" style={{ width: '100%' }}>
      <RouteWorkspaceCollaborationCard
        collaboration={state.collaboration}
        loading={loading}
        saving={savingCollaboration}
        form={collaborationForm}
        agentOptions={agentOptions}
        onSave={() => {
          void saveCollaboration();
        }}
      />

      <AgentToAgentBatchCard
        agents={sourceAgents}
        loading={loading}
        onAddLink={openAddLink}
        onAddAgent={openAddAgent}
        onEditAgentLinks={openBatchEdit}
      />

      <AgentToAgentTargetsCard
        rows={targetRows}
        loading={loading}
      />

      <AgentToAgentLinkModal
        open={linkModalOpen}
        saving={savingLink}
        form={linkForm}
        sourceOptions={agentOptions}
        targetOptions={targetOptions}
        onCancel={closeLinkModal}
        onSave={() => {
          void saveLink();
        }}
      />

      <AgentToAgentBatchModal
        open={batchModalOpen}
        saving={savingBatch}
        sourceAgent={editingSourceAgent}
        form={batchForm}
        targetOptions={batchTargetOptions}
        onCancel={closeBatchModal}
        onSave={() => {
          void saveBatch();
        }}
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
        agentOptions={agentOptions}
      />
    </Space>
  );
}

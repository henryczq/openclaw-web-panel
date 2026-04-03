import { Tag } from 'antd';
import { RULE_OPTIONS } from './constants.js';
import type {
  AgentToAgentLink,
  RouteAccountSelection,
  RouteWorkspaceAgent,
  RouteWorkspaceBinding,
  RouteWorkspaceSessionsVisibility,
  RuleKind,
  WorkspaceRecord,
  WorkspaceSource,
} from './types.js';

export function normalizeChannelId(value?: string) {
  return typeof value === 'string' ? value.trim().toLowerCase() : '';
}

export function getPeerKind(ruleKind?: RuleKind) {
  if (!ruleKind || ruleKind === 'account') {
    return undefined;
  }
  return ruleKind;
}

export function getRuleKind(binding: RouteWorkspaceBinding): RuleKind {
  return binding.peer?.kind || 'account';
}

export function getRuleDescription(ruleKind: RuleKind) {
  return RULE_OPTIONS.find((item) => item.value === ruleKind)?.description || '';
}

export function decodeAccountSelection(selection?: RouteAccountSelection, customAccountId?: string) {
  if (selection === 'any') {
    return { accountMode: 'any' as const, accountId: undefined };
  }
  if (selection === 'custom') {
    return {
      accountMode: 'named' as const,
      accountId: typeof customAccountId === 'string' ? customAccountId.trim() : '',
    };
  }
  if (typeof selection === 'string' && selection.startsWith('named:')) {
    return { accountMode: 'named' as const, accountId: selection.slice('named:'.length).trim() };
  }
  return { accountMode: 'default' as const, accountId: undefined };
}

export function getAccountSelection(binding: RouteWorkspaceBinding): RouteAccountSelection {
  if (binding.accountMode === 'any') {
    return 'any';
  }
  if (binding.accountMode === 'default') {
    return 'default';
  }
  return `named:${binding.accountId}`;
}

export function getWorkspaceDisplay(record: WorkspaceRecord) {
  if (record.workspaceSource === 'runtime') {
    return '未显式配置，运行时自动回退';
  }
  return record.effectiveWorkspace || record.workspace || '-';
}

export function getModelDisplay(record: WorkspaceRecord) {
  const primary = record.effectiveModelPrimary || record.modelPrimary;
  const fallbacks = record.effectiveModelFallbacks || record.modelFallbacks || [];
  if (!primary && fallbacks.length === 0) {
    return '未显式配置，运行时自动回退';
  }
  if (fallbacks.length === 0) {
    return primary || '-';
  }
  return `${primary || '未设置主模型'} + ${fallbacks.length} 个回退`;
}

export function getModelTag(source?: WorkspaceSource) {
  return getWorkspaceTag(source);
}

export function getWorkspaceTag(source?: WorkspaceSource) {
  if (source === 'explicit') {
    return <Tag color="processing">显式配置</Tag>;
  }
  if (source === 'default') {
    return <Tag color="gold">继承默认</Tag>;
  }
  return <Tag>运行时回退</Tag>;
}

export function getAgentWorkspaceEditValue(agent?: RouteWorkspaceAgent | null) {
  if (!agent) {
    return '';
  }
  const explicitWorkspace = typeof agent.workspace === 'string' ? agent.workspace.trim() : '';
  if (explicitWorkspace) {
    return explicitWorkspace;
  }
  if (agent.workspaceSource === 'default') {
    return typeof agent.effectiveWorkspace === 'string' ? agent.effectiveWorkspace.trim() : '';
  }
  return '';
}

export function normalizeAgentWorkspaceForSave(agent: RouteWorkspaceAgent | null, workspace?: string) {
  const nextWorkspace = typeof workspace === 'string' ? workspace.trim() : '';
  if (!agent) {
    return nextWorkspace;
  }
  const explicitWorkspace = typeof agent.workspace === 'string' ? agent.workspace.trim() : '';
  const effectiveWorkspace =
    typeof agent.effectiveWorkspace === 'string' ? agent.effectiveWorkspace.trim() : '';
  if (
    agent.workspaceSource === 'default' &&
    !explicitWorkspace &&
    nextWorkspace &&
    nextWorkspace === effectiveWorkspace
  ) {
    return '';
  }
  return nextWorkspace;
}

export function getAgentModelPrimaryEditValue(agent?: RouteWorkspaceAgent | null) {
  if (!agent) {
    return undefined;
  }
  const explicitPrimary = typeof agent.modelPrimary === 'string' ? agent.modelPrimary.trim() : '';
  if (explicitPrimary) {
    return explicitPrimary;
  }
  if (agent.modelSource === 'default') {
    return typeof agent.effectiveModelPrimary === 'string' ? agent.effectiveModelPrimary.trim() : undefined;
  }
  return undefined;
}

export function getAgentModelFallbacksEditValue(agent?: RouteWorkspaceAgent | null) {
  if (!agent) {
    return [];
  }
  if (agent.modelFallbacks.length > 0) {
    return agent.modelFallbacks;
  }
  if (agent.modelSource === 'default') {
    return agent.effectiveModelFallbacks;
  }
  return [];
}

export function normalizeAgentModelPrimaryForSave(agent: RouteWorkspaceAgent | null, modelPrimary?: string) {
  const nextPrimary = typeof modelPrimary === 'string' ? modelPrimary.trim() : '';
  if (!agent) {
    return nextPrimary;
  }
  const explicitPrimary = typeof agent.modelPrimary === 'string' ? agent.modelPrimary.trim() : '';
  const effectivePrimary =
    typeof agent.effectiveModelPrimary === 'string' ? agent.effectiveModelPrimary.trim() : '';
  if (agent.modelSource === 'default' && !explicitPrimary && nextPrimary && nextPrimary === effectivePrimary) {
    return '';
  }
  return nextPrimary;
}

export function normalizeAgentModelFallbacksForSave(agent: RouteWorkspaceAgent | null, modelFallbacks?: string[]) {
  const nextFallbacks = normalizeTagValues(modelFallbacks);
  if (!agent) {
    return nextFallbacks;
  }
  if (
    agent.modelSource === 'default' &&
    agent.modelFallbacks.length === 0 &&
    nextFallbacks.join('\n') === agent.effectiveModelFallbacks.join('\n')
  ) {
    return [];
  }
  return nextFallbacks;
}

export function getAgentLabel(agentId?: string, agentName?: string) {
  if (!agentId) {
    return '未选择代理（Agent）';
  }
  return agentName ? `${agentName} (${agentId})` : agentId;
}

export function normalizeTagValues(values?: string[]) {
  if (!Array.isArray(values)) {
    return [];
  }

  const seen = new Set<string>();
  const result: string[] = [];
  for (const value of values) {
    const trimmed = typeof value === 'string' ? value.trim() : '';
    if (!trimmed || seen.has(trimmed)) {
      continue;
    }
    seen.add(trimmed);
    result.push(trimmed);
  }
  return result;
}

function matchPattern(value: string, pattern: string) {
  if (pattern === '*') {
    return true;
  }

  if (!pattern.includes('*')) {
    return value === pattern;
  }

  const escaped = pattern.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const re = new RegExp(`^${escaped.replaceAll('\\*', '.*')}$`, 'i');
  return re.test(value);
}

export function isAgentAllowedByPatterns(agentId: string, allowPatterns: string[]) {
  if (allowPatterns.length === 0) {
    return true;
  }

  return allowPatterns.some((pattern) => matchPattern(agentId, pattern));
}

export function getCollaborationStatus(params: {
  sourceAgentId: string;
  sourceDelegationEnabled: boolean;
  targetAgentId: string;
  collaborationEnabled: boolean;
  sessionsVisibility: RouteWorkspaceSessionsVisibility;
  allowPatterns: string[];
}) {
  if (!params.sourceDelegationEnabled) {
    return {
      ready: false,
      text: '主代理未开启 sessions_* 调度工具',
    };
  }

  if (!params.collaborationEnabled) {
    return {
      ready: false,
      text: 'tools.agentToAgent.enabled 未开启',
    };
  }

  if (params.sessionsVisibility !== 'all') {
    return {
      ready: false,
      text: `tools.sessions.visibility=${params.sessionsVisibility}，跨代理可见范围不足`,
    };
  }

  const sourceAllowed = isAgentAllowedByPatterns(params.sourceAgentId, params.allowPatterns);
  const targetAllowed = isAgentAllowedByPatterns(params.targetAgentId, params.allowPatterns);
  if (!sourceAllowed || !targetAllowed) {
    return {
      ready: false,
      text: '不在 tools.agentToAgent.allow 允许范围内',
    };
  }

  return {
    ready: true,
    text: '配置完整，可用于主从代理协同',
  };
}

export function buildAgentToAgentLinks(params: {
  agents: RouteWorkspaceAgent[];
  collaborationEnabled: boolean;
  sessionsVisibility: RouteWorkspaceSessionsVisibility;
  allowPatterns: string[];
}): AgentToAgentLink[] {
  const agentNameMap = new Map(
    params.agents.map((agent) => [agent.agentId, agent.name] as const),
  );

  return params.agents
    .flatMap((agent) =>
      agent.allowedSubagentIds.map((targetAgentId) => {
        const status = getCollaborationStatus({
          sourceAgentId: agent.agentId,
          sourceDelegationEnabled: agent.delegationEnabled,
          targetAgentId,
          collaborationEnabled: params.collaborationEnabled,
          sessionsVisibility: params.sessionsVisibility,
          allowPatterns: params.allowPatterns,
        });

        return {
          key: `${agent.agentId}:${targetAgentId}`,
          sourceAgentId: agent.agentId,
          sourceAgentName: agent.name,
          sourceDelegationEnabled: agent.delegationEnabled,
          targetAgentId,
          targetAgentName: agentNameMap.get(targetAgentId) || '',
          collaborationReady: status.ready,
          statusText: status.text,
        };
      }),
    )
    .sort((left, right) => left.key.localeCompare(right.key));
}

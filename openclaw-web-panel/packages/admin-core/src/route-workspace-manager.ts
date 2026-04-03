import type {
  AccountOption,
  RouteWorkspaceAgent,
  RouteWorkspaceBinding,
  RouteWorkspaceCollaboration,
  RouteWorkspaceSessionsVisibility,
  RouteWorkspaceState,
} from '@openclaw-web-panel/admin-contract';
import { ConfigStore } from './config-store.js';
import {
  DEFAULT_ACCOUNT_ID,
  DEFAULT_AGENT_ID,
  isPlainObject,
  normalizeAgentId,
  normalizeChannelId,
  normalizeOptionalSafeId,
} from './shared.js';

type PeerKind = 'direct' | 'group' | 'channel';

type MutableConfig = Record<string, unknown> & {
  agents?: {
    list?: Array<Record<string, unknown>>;
    defaults?: {
      workspace?: string;
      model?: unknown;
    };
  };
  channels?: Record<string, unknown>;
  bindings?: BindingRecord[];
  tools?: {
    agentToAgent?: {
      enabled?: unknown;
      allow?: unknown;
    };
    sessions?: {
      visibility?: unknown;
    };
  };
};

const VALID_PEER_KINDS = new Set<PeerKind>(['direct', 'group', 'channel']);
const VALID_SESSIONS_VISIBILITY = new Set<RouteWorkspaceSessionsVisibility>(['self', 'tree', 'agent', 'all']);
const SESSION_TOOL_IDS = [
  'sessions_spawn',
  'sessions_list',
  'sessions_history',
  'sessions_send',
  'session_status',
] as const;

type BindingRecord = {
  agentId?: unknown;
  match?: {
    channel?: unknown;
    accountId?: unknown;
    peer?: {
      kind?: unknown;
      id?: unknown;
    };
  };
  type?: unknown;
  comment?: unknown;
};

function normalizeRouteAccountId(value: unknown): string {
  return typeof value === 'string' ? value.trim() : '';
}

function normalizeStringArray(value: unknown): string[] {
  if (!Array.isArray(value)) {
    return [];
  }

  return value
    .map((item) => (typeof item === 'string' ? item.trim() : ''))
    .filter(Boolean);
}

function normalizePeerKind(value: unknown): PeerKind | '' {
  const trimmed = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return VALID_PEER_KINDS.has(trimmed as PeerKind)
    ? (trimmed as PeerKind)
    : '';
}

function normalizeSessionsVisibility(value: unknown): RouteWorkspaceSessionsVisibility {
  const trimmed = typeof value === 'string' ? value.trim().toLowerCase() : '';
  return VALID_SESSIONS_VISIBILITY.has(trimmed as RouteWorkspaceSessionsVisibility)
    ? (trimmed as RouteWorkspaceSessionsVisibility)
    : 'tree';
}

function normalizeAllowedSubagentIds(agentId: string, value: unknown): string[] {
  const seen = new Set<string>();
  const result: string[] = [];

  for (const rawValue of normalizeStringArray(value)) {
    const normalized = normalizeOptionalSafeId(rawValue);
    if (!normalized || normalized === agentId || seen.has(normalized)) {
      continue;
    }
    seen.add(normalized);
    result.push(normalized);
  }

  return result.sort((left, right) => left.localeCompare(right));
}

function resolveAgentAllowTools(agentEntry: Record<string, unknown>): string[] {
  return isPlainObject(agentEntry.tools) ? normalizeStringArray(agentEntry.tools.allow) : [];
}

function isDelegationEnabled(agentEntry: Record<string, unknown>): boolean {
  const allowTools = resolveAgentAllowTools(agentEntry);
  return SESSION_TOOL_IDS.every((toolId) => allowTools.includes(toolId));
}

function getAllowedSubagentIds(agentEntry: Record<string, unknown>, agentId: string): string[] {
  return isPlainObject(agentEntry.subagents)
    ? normalizeAllowedSubagentIds(agentId, agentEntry.subagents.allowAgents)
    : [];
}

function getCollaborationState(config: MutableConfig): RouteWorkspaceCollaboration {
  const toolsRoot = isPlainObject(config.tools) ? config.tools : undefined;
  const agentToAgent = isPlainObject(toolsRoot?.agentToAgent) ? toolsRoot.agentToAgent : undefined;
  const sessions = isPlainObject(toolsRoot?.sessions) ? toolsRoot.sessions : undefined;

  return {
    enabled: agentToAgent?.enabled === true,
    allowPatterns: normalizeStringArray(agentToAgent?.allow),
    sessionsVisibility: normalizeSessionsVisibility(sessions?.visibility),
  };
}

function listAgentEntries(config: MutableConfig): Record<string, unknown>[] {
  const list = config.agents?.list;
  if (!Array.isArray(list)) {
    return [];
  }

  return list.filter((entry) => isPlainObject(entry) && entry.id);
}

function resolveDefaultAgentId(config: MutableConfig): string {
  const entries = listAgentEntries(config);
  if (entries.length === 0) {
    return DEFAULT_AGENT_ID;
  }

  const markedDefault = entries.find((entry) => Boolean(entry.default));
  return normalizeAgentId(markedDefault?.id || entries[0]?.id || DEFAULT_AGENT_ID);
}

function getDefaultWorkspace(config: MutableConfig): string {
  const defaults = isPlainObject(config.agents) ? config.agents.defaults : undefined;
  return typeof defaults?.workspace === 'string' ? defaults.workspace.trim() : '';
}

function buildWorkspaceInfo(
  config: MutableConfig,
  agentEntry: Record<string, unknown> | null,
  agentId: string,
): Pick<RouteWorkspaceAgent, 'workspace' | 'effectiveWorkspace' | 'workspaceSource'> {
  const explicitWorkspace =
    typeof agentEntry?.workspace === 'string' ? agentEntry.workspace.trim() : '';
  if (explicitWorkspace) {
    return {
      workspace: explicitWorkspace,
      effectiveWorkspace: explicitWorkspace,
      workspaceSource: 'explicit',
    };
  }

  const defaultAgentId = resolveDefaultAgentId(config);
  const defaultWorkspace = getDefaultWorkspace(config);
  if (agentId === defaultAgentId && defaultWorkspace) {
    return {
      workspace: '',
      effectiveWorkspace: defaultWorkspace,
      workspaceSource: 'default',
    };
  }

  return {
    workspace: '',
    effectiveWorkspace: '',
    workspaceSource: 'runtime',
  };
}

function normalizeModelPrimary(value: unknown): string {
  if (typeof value === 'string') {
    return value.trim();
  }
  if (!isPlainObject(value)) {
    return '';
  }
  return typeof value.primary === 'string' ? value.primary.trim() : '';
}

function normalizeModelFallbacks(value: unknown): string[] {
  if (!isPlainObject(value) || !Array.isArray(value.fallbacks)) {
    return [];
  }
  return normalizeStringArray(value.fallbacks);
}

function buildModelInfo(
  config: MutableConfig,
  agentEntry: Record<string, unknown> | null,
): Pick<RouteWorkspaceAgent, 'modelPrimary' | 'effectiveModelPrimary' | 'modelFallbacks' | 'effectiveModelFallbacks' | 'modelSource'> {
  const explicitModelPrimary = normalizeModelPrimary(agentEntry?.model);
  const explicitModelFallbacks = normalizeModelFallbacks(agentEntry?.model);
  if (explicitModelPrimary || explicitModelFallbacks.length > 0) {
    return {
      modelPrimary: explicitModelPrimary,
      effectiveModelPrimary: explicitModelPrimary,
      modelFallbacks: explicitModelFallbacks,
      effectiveModelFallbacks: explicitModelFallbacks,
      modelSource: 'explicit',
    };
  }

  const defaultModelPrimary = normalizeModelPrimary(config.agents?.defaults?.model);
  const defaultModelFallbacks = normalizeModelFallbacks(config.agents?.defaults?.model);
  if (defaultModelPrimary || defaultModelFallbacks.length > 0) {
    return {
      modelPrimary: '',
      effectiveModelPrimary: defaultModelPrimary,
      modelFallbacks: [],
      effectiveModelFallbacks: defaultModelFallbacks,
      modelSource: 'default',
    };
  }

  return {
    modelPrimary: '',
    effectiveModelPrimary: '',
    modelFallbacks: [],
    effectiveModelFallbacks: [],
    modelSource: 'runtime',
  };
}

function buildAgentMap(
  config: MutableConfig,
  routeBindings: BindingRecord[],
): Map<string, RouteWorkspaceAgent> {
  const entries = listAgentEntries(config);
  const map = new Map<string, RouteWorkspaceAgent>();
  const defaultAgentId = resolveDefaultAgentId(config);

  for (const entry of entries) {
    const agentId = normalizeAgentId(entry.id);
    map.set(agentId, {
      agentId,
      name: typeof entry.name === 'string' ? entry.name.trim() : '',
      isDefault: Boolean(entry.default),
      exists: true,
      delegationEnabled: isDelegationEnabled(entry),
      allowedSubagentIds: getAllowedSubagentIds(entry, agentId),
      ...buildWorkspaceInfo(config, entry, agentId),
      ...buildModelInfo(config, entry),
    });
  }

  for (const binding of routeBindings) {
    const agentId = normalizeAgentId(binding.agentId);
    if (!agentId || map.has(agentId)) {
      continue;
    }

    map.set(agentId, {
      agentId,
      name: '',
      isDefault: false,
      exists: false,
      delegationEnabled: false,
      allowedSubagentIds: [],
      ...buildWorkspaceInfo(config, null, agentId),
      ...buildModelInfo(config, null),
    });
  }

  const currentDefault = map.get(defaultAgentId);
  if (currentDefault) {
    map.set(defaultAgentId, {
      ...currentDefault,
      isDefault: true,
      exists: currentDefault.exists || entries.length === 0,
    });
  } else {
    map.set(defaultAgentId, {
      agentId: defaultAgentId,
      name: '',
      isDefault: true,
      exists: true,
      delegationEnabled: false,
      allowedSubagentIds: [],
      ...buildWorkspaceInfo(config, null, defaultAgentId),
      ...buildModelInfo(config, null),
    });
  }

  return map;
}

function listRouteBindingsWithIndex(config: MutableConfig): Array<{
  binding: BindingRecord;
  index: number;
  channelId: string;
}> {
  const bindings = Array.isArray(config.bindings) ? (config.bindings as BindingRecord[]) : [];
  const result: Array<{ binding: BindingRecord; index: number; channelId: string }> = [];

  bindings.forEach((binding, index) => {
    if ((binding.type && binding.type !== 'route') || !isPlainObject(binding.match)) {
      return;
    }

    const channelId = normalizeChannelId(binding.match.channel);
    if (!channelId) {
      return;
    }

    result.push({ binding, index, channelId });
  });

  return result;
}

function buildChannelIdList(config: MutableConfig, routeBindings: BindingRecord[]): string[] {
  const values = new Set<string>();
  const channels = isPlainObject(config.channels) ? config.channels : {};

  for (const channelId of Object.keys(channels)) {
    const normalized = normalizeChannelId(channelId);
    if (normalized) {
      values.add(normalized);
    }
  }

  for (const binding of routeBindings) {
    const channelId = normalizeChannelId(binding.match?.channel);
    if (channelId) {
      values.add(channelId);
    }
  }

  return Array.from(values).sort((left, right) => left.localeCompare(right));
}

function buildAccountOptionsByChannel(
  config: MutableConfig,
  routeBindings: BindingRecord[],
): Record<string, AccountOption[]> {
  const result = new Map<string, Map<string, AccountOption>>();
  const channels = isPlainObject(config.channels) ? config.channels : {};

  const ensureChannelMap = (channelId: string): Map<string, AccountOption> => {
    const existing = result.get(channelId);
    if (existing) {
      return existing;
    }

    const created = new Map<string, AccountOption>();
    result.set(channelId, created);
    return created;
  };

  const upsertAccount = (channelId: string, accountId: string, label: string): void => {
    if (!channelId || !accountId || accountId === DEFAULT_ACCOUNT_ID) {
      return;
    }

    const channelMap = ensureChannelMap(channelId);
    if (!channelMap.has(accountId)) {
      channelMap.set(accountId, {
        accountId,
        label: label || accountId,
      });
    }
  };

  const resolveAccountLabel = (accountId: string, accountConfig: unknown): string => {
    if (!isPlainObject(accountConfig)) {
      return accountId;
    }

    const name = typeof accountConfig.name === 'string' ? accountConfig.name.trim() : '';
    const botName = typeof accountConfig.botName === 'string' ? accountConfig.botName.trim() : '';
    const displayName = name || botName;

    return displayName && displayName !== accountId
      ? `${displayName} (${accountId})`
      : accountId;
  };

  for (const [rawChannelId, channel] of Object.entries(channels)) {
    const channelId = normalizeChannelId(rawChannelId);
    if (!channelId || !isPlainObject(channel) || !isPlainObject(channel.accounts)) {
      continue;
    }

    for (const [rawAccountId, accountConfig] of Object.entries(channel.accounts)) {
      const accountId = normalizeRouteAccountId(rawAccountId);
      if (!accountId || accountId === DEFAULT_ACCOUNT_ID) {
        continue;
      }

      upsertAccount(channelId, accountId, resolveAccountLabel(accountId, accountConfig));
    }
  }

  for (const binding of routeBindings) {
    const channelId = normalizeChannelId(binding.match?.channel);
    const rawAccountId =
      typeof binding.match?.accountId === 'string' ? binding.match.accountId.trim() : '';
    if (!channelId || !rawAccountId || rawAccountId === '*') {
      continue;
    }

    const accountId = normalizeRouteAccountId(rawAccountId);
    if (accountId === DEFAULT_ACCOUNT_ID) {
      continue;
    }

    upsertAccount(channelId, accountId, accountId);
  }

  const plain: Record<string, AccountOption[]> = {};
  for (const [channelId, channelMap] of result.entries()) {
    plain[channelId] = Array.from(channelMap.values()).sort((left, right) =>
      left.accountId.localeCompare(right.accountId),
    );
  }

  return plain;
}

function buildRouteRecord(
  entry: { binding: BindingRecord; index: number; channelId: string },
  agentMap: Map<string, RouteWorkspaceAgent>,
): RouteWorkspaceBinding {
  const binding = entry.binding;
  const rawAccountId =
    typeof binding.match?.accountId === 'string' ? binding.match.accountId.trim() : '';
  const accountSpecified = rawAccountId === '*' || Boolean(rawAccountId);
  const accountMode = rawAccountId === '*'
    ? 'any'
    : normalizeRouteAccountId(rawAccountId || DEFAULT_ACCOUNT_ID) === DEFAULT_ACCOUNT_ID
      ? 'default'
      : 'named';
  const accountId = rawAccountId === '*'
    ? '*'
    : normalizeRouteAccountId(rawAccountId || DEFAULT_ACCOUNT_ID) || DEFAULT_ACCOUNT_ID;
  const peerKind = normalizePeerKind(binding.match?.peer?.kind);
  const peerId =
    typeof binding.match?.peer?.id === 'string' || typeof binding.match?.peer?.id === 'number'
      ? String(binding.match.peer.id).trim()
      : '';
  const agentId = normalizeAgentId(binding.agentId);
  const agent = agentMap.get(agentId) || {
    agentId,
    name: '',
    exists: false,
    isDefault: false,
    delegationEnabled: false,
    allowedSubagentIds: [],
    workspace: '',
    effectiveWorkspace: '',
    workspaceSource: 'runtime' as const,
  };

  return {
    bindingId: String(entry.index),
    channelId: entry.channelId,
    accountMode,
    accountId,
    accountSpecified,
    peer: peerKind && peerId ? { kind: peerKind, id: peerId } : undefined,
    agentId,
    agentName: agent.name,
    agentExists: agent.exists,
    workspace: agent.workspace,
    effectiveWorkspace: agent.effectiveWorkspace,
    workspaceSource: agent.workspaceSource,
    isDefaultAgent: agent.isDefault,
  };
}

function buildBindingPayload(input: {
  channelId?: string;
  agentId?: string;
  accountMode?: 'default' | 'named' | 'any';
  accountId?: string;
  peerKind?: string;
  peerId?: string;
}): { success: boolean; message?: string; binding?: BindingRecord } {
  const channelId = normalizeChannelId(input.channelId);
  if (!channelId) {
    return { success: false, message: '缺少渠道 ID（channelId）' };
  }

  const agentId = normalizeOptionalSafeId(input.agentId);
  if (!agentId) {
    return { success: false, message: '缺少代理 ID（agentId）' };
  }

  const accountMode = input.accountMode === 'any'
    ? 'any'
    : input.accountMode === 'named'
      ? 'named'
      : 'default';
  const match: NonNullable<BindingRecord['match']> = {
    channel: channelId,
  };

  if (accountMode === 'any') {
    match.accountId = '*';
  } else if (accountMode === 'named') {
    const accountId = normalizeRouteAccountId(input.accountId);
    if (!accountId) {
      return { success: false, message: '命名账号路由必须提供 accountId' };
    }
    match.accountId = accountId;
  } else {
    match.accountId = DEFAULT_ACCOUNT_ID;
  }

  const hasPeerKind = typeof input.peerKind === 'string' && input.peerKind.trim();
  const hasPeerId = typeof input.peerId === 'string' && input.peerId.trim();
  if (hasPeerKind || hasPeerId) {
    const peerKind = normalizePeerKind(input.peerKind);
    const peerId = typeof input.peerId === 'string' ? input.peerId.trim() : '';
    if (!peerKind || !peerId) {
      return { success: false, message: 'peerKind 和 peerId 必须同时提供' };
    }
    match.peer = { kind: peerKind, id: peerId };
  }

  return {
    success: true,
    binding: { agentId, match },
  };
}

export class RouteWorkspaceManager {
  constructor(private readonly store = new ConfigStore()) {}

  listState(): RouteWorkspaceState {
    const config = this.store.readParsed<MutableConfig>();
    const routeBindings = listRouteBindingsWithIndex(config);
    const agentMap = buildAgentMap(
      config,
      routeBindings.map((entry) => entry.binding),
    );

    return {
      channels: buildChannelIdList(config, routeBindings.map((entry) => entry.binding)),
      accountsByChannel: buildAccountOptionsByChannel(config, routeBindings.map((entry) => entry.binding)),
      defaultAgentId: resolveDefaultAgentId(config),
      defaultWorkspace: getDefaultWorkspace(config),
      collaboration: getCollaborationState(config),
      agents: Array.from(agentMap.values()).sort((left, right) => {
        if (left.isDefault !== right.isDefault) {
          return left.isDefault ? -1 : 1;
        }
        return left.agentId.localeCompare(right.agentId);
      }),
      bindings: routeBindings.map((entry) => buildRouteRecord(entry, agentMap)),
    };
  }

  saveAgent(input: {
    agentId?: string;
    name?: string;
    workspace?: string;
    modelPrimary?: string;
    modelFallbacks?: string[];
    delegationEnabled?: boolean;
    allowedSubagentIds?: string[];
  }): RouteWorkspaceState {
    const agentId = normalizeOptionalSafeId(input.agentId);
    if (!agentId) {
      throw new Error('缺少代理 ID（agentId）');
    }

    const config = this.store.readParsed<MutableConfig>();
    if (!isPlainObject(config.agents)) {
      config.agents = {};
    }
    const agentsRoot = config.agents as NonNullable<MutableConfig['agents']>;
    if (!Array.isArray(agentsRoot.list)) {
      agentsRoot.list = [];
    }

    const agents = agentsRoot.list as Array<Record<string, unknown>>;
    const existingIndex = agents.findIndex((entry) => normalizeAgentId(entry.id) === agentId);
    const current: Record<string, unknown> = existingIndex >= 0 ? { ...agents[existingIndex] } : { id: agentId };
    current.id = agentId;

    if (Object.prototype.hasOwnProperty.call(input, 'name')) {
      const nextName = typeof input.name === 'string' ? input.name.trim() : '';
      if (nextName) {
        current.name = nextName;
      } else {
        delete current.name;
      }
    }

    if (Object.prototype.hasOwnProperty.call(input, 'workspace')) {
      const nextWorkspace = typeof input.workspace === 'string' ? input.workspace.trim() : '';
      if (nextWorkspace) {
        current.workspace = nextWorkspace;
      } else {
        delete current.workspace;
      }
    }

    if (
      Object.prototype.hasOwnProperty.call(input, 'modelPrimary') ||
      Object.prototype.hasOwnProperty.call(input, 'modelFallbacks')
    ) {
      const currentModel = isPlainObject(current.model) ? { ...current.model } : {};
      const nextPrimary = Object.prototype.hasOwnProperty.call(input, 'modelPrimary')
        ? (typeof input.modelPrimary === 'string' ? input.modelPrimary.trim() : '')
        : normalizeModelPrimary(currentModel);
      const nextFallbacks = Object.prototype.hasOwnProperty.call(input, 'modelFallbacks')
        ? normalizeStringArray(input.modelFallbacks)
        : normalizeModelFallbacks(currentModel);

      if (nextPrimary) {
        currentModel.primary = nextPrimary;
      } else {
        delete currentModel.primary;
      }

      if (nextFallbacks.length > 0) {
        currentModel.fallbacks = nextFallbacks;
      } else {
        delete currentModel.fallbacks;
      }

      if (Object.keys(currentModel).length > 0) {
        current.model = currentModel;
      } else {
        delete current.model;
      }
    }

    if (Object.prototype.hasOwnProperty.call(input, 'delegationEnabled')) {
      const tools = isPlainObject(current.tools) ? { ...current.tools } : {};
      const allowTools = normalizeStringArray(tools.allow);
      const nextAllowTools = input.delegationEnabled
        ? Array.from(new Set([...allowTools, ...SESSION_TOOL_IDS]))
        : allowTools.filter((toolId) => !SESSION_TOOL_IDS.includes(toolId as (typeof SESSION_TOOL_IDS)[number]));

      if (nextAllowTools.length > 0) {
        tools.allow = nextAllowTools;
      } else {
        delete tools.allow;
      }

      if (Object.keys(tools).length > 0) {
        current.tools = tools;
      } else {
        delete current.tools;
      }
    }

    if (Object.prototype.hasOwnProperty.call(input, 'allowedSubagentIds')) {
      const nextAllowedAgents = normalizeAllowedSubagentIds(agentId, input.allowedSubagentIds);
      const subagents = isPlainObject(current.subagents) ? { ...current.subagents } : {};
      if (nextAllowedAgents.length > 0) {
        subagents.allowAgents = nextAllowedAgents;
      } else {
        delete subagents.allowAgents;
      }

      if (Object.keys(subagents).length > 0) {
        current.subagents = subagents;
      } else {
        delete current.subagents;
      }
    }

    if (existingIndex >= 0) {
      agents[existingIndex] = current;
    } else {
      agents.push(current);
    }

    this.store.saveParsed(config);
    return this.listState();
  }

  saveCollaboration(input: {
    enabled?: boolean;
    allowPatterns?: string[];
    sessionsVisibility?: RouteWorkspaceSessionsVisibility;
  }): RouteWorkspaceState {
    const config = this.store.readParsed<MutableConfig>();
    if (!isPlainObject(config.tools)) {
      config.tools = {};
    }

    const toolsRoot = config.tools as NonNullable<MutableConfig['tools']>;

    if (
      Object.prototype.hasOwnProperty.call(input, 'enabled') ||
      Object.prototype.hasOwnProperty.call(input, 'allowPatterns')
    ) {
      const agentToAgent = isPlainObject(toolsRoot.agentToAgent) ? { ...toolsRoot.agentToAgent } : {};

      if (Object.prototype.hasOwnProperty.call(input, 'enabled')) {
        agentToAgent.enabled = input.enabled === true;
      }

      if (Object.prototype.hasOwnProperty.call(input, 'allowPatterns')) {
        const allowPatterns = normalizeStringArray(input.allowPatterns);
        if (allowPatterns.length > 0) {
          agentToAgent.allow = allowPatterns;
        } else {
          delete agentToAgent.allow;
        }
      }

      if (Object.keys(agentToAgent).length > 0) {
        toolsRoot.agentToAgent = agentToAgent;
      } else {
        delete toolsRoot.agentToAgent;
      }
    }

    if (Object.prototype.hasOwnProperty.call(input, 'sessionsVisibility')) {
      const sessions = isPlainObject(toolsRoot.sessions) ? { ...toolsRoot.sessions } : {};
      sessions.visibility = normalizeSessionsVisibility(input.sessionsVisibility);
      toolsRoot.sessions = sessions;
    }

    this.store.saveParsed(config);
    return this.listState();
  }

  saveBinding(input: {
    bindingId?: string;
    channelId?: string;
    agentId?: string;
    accountMode?: 'default' | 'named' | 'any';
    accountId?: string;
    peerKind?: string;
    peerId?: string;
  }): RouteWorkspaceState {
    const built = buildBindingPayload(input);
    if (!built.success || !built.binding) {
      throw new Error(built.message);
    }

    const config = this.store.readParsed<MutableConfig>();
    const bindings = Array.isArray(config.bindings) ? [...(config.bindings as BindingRecord[])] : [];
    const index = Number.parseInt(String(input.bindingId ?? ''), 10);
    const current = Number.isInteger(index) && index >= 0 && index < bindings.length
      ? bindings[index]
      : null;

    if (current) {
      bindings[index] = {
        ...(current.type ? { type: current.type } : {}),
        ...(current.comment ? { comment: current.comment } : {}),
        ...built.binding,
      };
    } else {
      bindings.push(built.binding);
    }

    config.bindings = bindings;
    this.store.saveParsed(config);
    return this.listState();
  }

  deleteAgent(agentIdInput: string): RouteWorkspaceState {
    const agentId = normalizeOptionalSafeId(agentIdInput);
    if (!agentId) {
      throw new Error('缺少代理 ID（agentId）');
    }

    const config = this.store.readParsed<MutableConfig>();
    const defaultAgentId = resolveDefaultAgentId(config);
    if (agentId === defaultAgentId) {
      throw new Error(`默认代理 ${agentId} 不能删除`);
    }

    const routeBindings = listRouteBindingsWithIndex(config);
    const usedByBindings = routeBindings.filter(
      (entry) => normalizeAgentId(entry.binding.agentId) === agentId,
    );
    if (usedByBindings.length > 0) {
      throw new Error(`代理 ${agentId} 仍被 ${usedByBindings.length} 条路由规则引用`);
    }

    const agents = Array.isArray(config.agents?.list) ? [...config.agents.list] : [];
    const existingIndex = agents.findIndex((entry) => normalizeAgentId(entry.id) === agentId);
    if (existingIndex < 0) {
      throw new Error(`未找到代理 ${agentId}`);
    }

    agents.splice(existingIndex, 1);
    if (!isPlainObject(config.agents)) {
      config.agents = {};
    }
    const agentsRoot = config.agents as NonNullable<MutableConfig['agents']>;

    if (agents.length > 0) {
      agentsRoot.list = agents;
    } else {
      delete agentsRoot.list;
      if (Object.keys(agentsRoot).length === 0) {
        delete config.agents;
      }
    }

    this.store.saveParsed(config);
    return this.listState();
  }

  deleteBinding(bindingIdInput: string): RouteWorkspaceState {
    const config = this.store.readParsed<MutableConfig>();
    const bindings = Array.isArray(config.bindings) ? [...(config.bindings as BindingRecord[])] : [];
    const bindingId = Number.parseInt(String(bindingIdInput ?? ''), 10);
    if (!Number.isInteger(bindingId) || bindingId < 0 || bindingId >= bindings.length) {
      throw new Error('未找到路由规则');
    }

    bindings.splice(bindingId, 1);
    if (bindings.length > 0) {
      config.bindings = bindings;
    } else {
      delete config.bindings;
    }

    this.store.saveParsed(config);
    return this.listState();
  }
}

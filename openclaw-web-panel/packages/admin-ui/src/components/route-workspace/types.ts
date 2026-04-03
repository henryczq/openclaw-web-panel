import type {
  AccountOption as ContractAccountOption,
  RouteWorkspaceAgent as ContractRouteWorkspaceAgent,
  RouteWorkspaceBinding as ContractRouteWorkspaceBinding,
  RouteWorkspaceSessionsVisibility as ContractRouteWorkspaceSessionsVisibility,
} from '@openclaw-web-panel/admin-contract';

export type WorkspaceSource = NonNullable<ContractRouteWorkspaceAgent['workspaceSource']>;
export type AccountMode = ContractRouteWorkspaceBinding['accountMode'];
export type PeerKind = NonNullable<NonNullable<ContractRouteWorkspaceBinding['peer']>['kind']>;
export type RuleKind = 'account' | PeerKind;
export type RouteWorkspaceSessionsVisibility = ContractRouteWorkspaceSessionsVisibility;

export type RoutePeer = NonNullable<ContractRouteWorkspaceBinding['peer']>;
export type RouteWorkspaceAgent = ContractRouteWorkspaceAgent;
export type RouteWorkspaceBinding = ContractRouteWorkspaceBinding;
export type AccountOption = ContractAccountOption;

export type RouteAccountSelection = 'default' | 'any' | 'custom' | `named:${string}`;

export type RouteFormValues = {
  ruleKind: RuleKind;
  channelId: string;
  accountSelection: RouteAccountSelection;
  accountId?: string;
  peerId?: string;
  agentId: string;
};

export type AgentFormValues = {
  agentId: string;
  name?: string;
  workspace?: string;
  modelPrimary?: string;
  modelFallbacks?: string[];
  delegationEnabled?: boolean;
  allowedSubagentIds?: string[];
};

export type CollaborationFormValues = {
  enabled: boolean;
  allowPatterns?: string[];
  sessionsVisibility: RouteWorkspaceSessionsVisibility;
};

export type AgentToAgentLink = {
  key: string;
  sourceAgentId: string;
  sourceAgentName: string;
  sourceDelegationEnabled: boolean;
  targetAgentId: string;
  targetAgentName: string;
  collaborationReady: boolean;
  statusText: string;
};

export type AgentToAgentLinkFormValues = {
  sourceAgentId: string;
  targetAgentId: string;
};

export type AgentToAgentBatchFormValues = {
  sourceAgentId: string;
  delegationEnabled: boolean;
  allowedSubagentIds?: string[];
};

export type WorkspaceRecord = {
  workspace?: string;
  effectiveWorkspace?: string;
  workspaceSource?: WorkspaceSource;
  modelPrimary?: string;
  effectiveModelPrimary?: string;
  modelFallbacks?: string[];
  effectiveModelFallbacks?: string[];
  modelSource?: WorkspaceSource;
};

import { Tabs } from 'antd';
import { AgentToAgentPage } from './channels/AgentToAgentPage.js';
import { RouteWorkspacePage } from './channels/RouteWorkspacePage.js';
import { WorkspaceDocsPage } from './channels/WorkspaceDocsPage.js';
import { WorkspaceIntroductionPage } from './channels/WorkspaceIntroductionPage.js';

const TEXT = {
  routeWorkspace: '\u8def\u7531\u4e0e\u5de5\u4f5c\u7a7a\u95f4',
  agentToAgent: '\u8de8\u4ee3\u7406\u901a\u4fe1',
  workspaceDocs: '\u5de5\u4f5c\u7a7a\u95f4\u6587\u4ef6',
  workspaceIntroduction: '\u7a7a\u95f4\u64cd\u4f5c\u624b\u518c',
} as const;

export function WorkspacePage({
  onChanged,
}: {
  onChanged?: () => void;
}) {
  return (
    <Tabs
      defaultActiveKey="route-workspace"
      items={[
        {
          key: 'route-workspace',
          label: TEXT.routeWorkspace,
          children: <RouteWorkspacePage onChanged={onChanged} />,
        },
        {
          key: 'agent-to-agent',
          label: TEXT.agentToAgent,
          children: <AgentToAgentPage onChanged={onChanged} />,
        },
        {
          key: 'workspace-docs',
          label: TEXT.workspaceDocs,
          children: <WorkspaceDocsPage />,
        },
        {
          key: 'workspace-introduction',
          label: TEXT.workspaceIntroduction,
          children: <WorkspaceIntroductionPage />,
        },
      ]}
    />
  );
}

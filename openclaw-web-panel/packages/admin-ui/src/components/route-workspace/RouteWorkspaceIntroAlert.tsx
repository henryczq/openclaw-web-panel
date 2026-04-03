import { Alert, Typography } from 'antd';

const { Paragraph, Text } = Typography;

export function RouteWorkspaceIntroAlert({
  defaultAgentId,
  defaultWorkspace,
}: {
  defaultAgentId?: string;
  defaultWorkspace?: string;
}) {
  return (
    <Alert
      type="info"
      showIcon
      message="先维护代理工作空间，再配置默认路由，最后补充特殊对象覆盖规则"
      description={(
        <div>
          <Paragraph style={{ marginBottom: 6 }}>
            “账号默认路由”表示某个账号收到的消息默认进入哪个代理（Agent）；“特殊对象路由”表示某个账号下的私聊用户、群聊或频道命中后覆盖默认路由。
          </Paragraph>
          <Paragraph style={{ marginBottom: 0 }}>
            当前默认代理为 <Text code>{defaultAgentId}</Text>
            {defaultWorkspace ? <>，默认工作空间为 <Text code>{defaultWorkspace}</Text></> : null}。特殊对象路由优先于账号默认路由。
          </Paragraph>
        </div>
      )}
    />
  );
}

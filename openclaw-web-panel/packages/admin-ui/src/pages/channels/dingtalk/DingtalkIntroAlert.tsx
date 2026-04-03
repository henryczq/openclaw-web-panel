import { Alert, Typography } from 'antd';

const { Paragraph, Text } = Typography;

export function DingtalkIntroAlert() {
  return (
    <Alert
      type="info"
      showIcon
      message="钉钉"
      description={(
        <div>
          <Paragraph style={{ marginBottom: 6 }}>
            这里维护 <Text code>channels.dingtalk-connector</Text>。默认配置写在顶层，命名账号写入{' '}
            <Text code>channels.dingtalk-connector.accounts.&lt;accountId&gt;</Text>。
          </Paragraph>
          <Paragraph style={{ marginBottom: 0 }}>
            路由与工作空间仍在“路由与工作空间”页签里配置；这一页只负责插件原生字段，不改动{' '}
            <Text code>openclaw-main</Text> 的运行逻辑。
          </Paragraph>
        </div>
      )}
    />
  );
}

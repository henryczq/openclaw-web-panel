import { Alert, Typography } from 'antd';

const { Paragraph, Text } = Typography;

export function WecomAppIntroAlert() {
  return (
    <Alert
      type="info"
      showIcon
      message="企业微信应用"
      description={(
        <div>
          <Paragraph style={{ marginBottom: 6 }}>
            默认配置写在 <Text code>channels.wecom-app</Text>，命名账号会保存到{' '}
            <Text code>channels.wecom-app.accounts.&lt;accountId&gt;</Text>。
          </Paragraph>
          <Paragraph style={{ marginBottom: 0 }}>
            这里同时管理 Webhook、主动发信、入站媒体与语音 / ASR 等插件原生字段，不改动{' '}
            <Text code>openclaw-main</Text> 的核心路由逻辑。
          </Paragraph>
        </div>
      )}
    />
  );
}

import { LockOutlined, UserOutlined } from '@ant-design/icons';
import { Alert, App, Button, Card, Form, Input, Space, Typography } from 'antd';
import { useMemo, useState } from 'react';
import type { AdminAuthStatus } from '@openclaw-web-panel/admin-contract';
import { useAdminClient } from '../../app/AdminClientContext.js';

const { Paragraph, Text, Title } = Typography;

function buildAccountDescription(authStatusHint?: AdminAuthStatus | null) {
  if (authStatusHint?.authMode === 'configured') {
    return (
      <Space direction="vertical" size={4}>
        <Text>当前服务端已启用登录校验，账号或密码已被环境变量覆盖。</Text>
        <Text>默认的 <Text code>user</Text> / <Text code>password</Text> 在这个环境里通常不会生效。</Text>
        <Text type="secondary">
          如果这是开发环境但仍要求登录，请检查 <Text code>OPENCLAW_WEB_PANEL_AUTH</Text>、<Text code>NODE_ENV</Text>、
          <Text code>OPENCLAW_WEB_PANEL_USERNAME</Text> 和 <Text code>OPENCLAW_WEB_PANEL_PASSWORD</Text>。
        </Text>
      </Space>
    );
  }

  if (authStatusHint?.authMode === 'default') {
    return (
      <Space direction="vertical" size={4}>
        <Text>服务端支持环境变量覆盖用户名和密码。</Text>
        <Text>
          当前未检测到覆盖时，可使用 <Text code>user</Text> / <Text code>password</Text>。
        </Text>
      </Space>
    );
  }

  return (
    <Space direction="vertical" size={4}>
      <Text>服务端支持环境变量覆盖用户名和密码。</Text>
      <Text>
        如果当前环境没有覆盖认证配置，默认使用 <Text code>user</Text> / <Text code>password</Text>。
      </Text>
    </Space>
  );
}

export function AdminLoginPage({
  authStatusHint,
  onLoggedIn,
}: {
  authStatusHint?: AdminAuthStatus | null;
  onLoggedIn: (status: AdminAuthStatus) => void;
}) {
  const client = useAdminClient();
  const { message } = App.useApp();
  const [form] = Form.useForm<{ username: string; password: string }>();
  const [submitting, setSubmitting] = useState(false);

  const accountDescription = useMemo(() => buildAccountDescription(authStatusHint), [authStatusHint]);

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        padding: 24,
      }}
    >
      <Card
        style={{ width: '100%', maxWidth: 440 }}
        styles={{
          body: {
            padding: 28,
          },
        }}
      >
        <Space direction="vertical" size={18} style={{ width: '100%' }}>
          <div>
            <Title level={2} style={{ marginBottom: 8 }}>
              OpenClaw Panel 登录
            </Title>
            <Paragraph type="secondary" style={{ marginBottom: 0 }}>
              登录后才能使用网页管理功能。
            </Paragraph>
          </div>

          <Alert
            type="info"
            showIcon
            message="账号说明"
            description={accountDescription}
          />

          <Form
            form={form}
            layout="vertical"
            autoComplete="off"
            onFinish={async (values) => {
              try {
                setSubmitting(true);
                const status = await client.login(values.username, values.password);
                message.success('登录成功');
                onLoggedIn(status);
              } catch (error) {
                message.error(error instanceof Error ? error.message : '登录失败');
              } finally {
                setSubmitting(false);
              }
            }}
          >
            <Form.Item
              name="username"
              label="用户名"
              rules={[{ required: true, message: '请输入用户名' }]}
            >
              <Input prefix={<UserOutlined />} placeholder="请输入用户名" />
            </Form.Item>

            <Form.Item
              name="password"
              label="密码"
              rules={[{ required: true, message: '请输入密码' }]}
            >
              <Input.Password prefix={<LockOutlined />} placeholder="请输入密码" />
            </Form.Item>

            <Button type="primary" htmlType="submit" block loading={submitting}>
              登录
            </Button>
          </Form>
        </Space>
      </Card>
    </div>
  );
}

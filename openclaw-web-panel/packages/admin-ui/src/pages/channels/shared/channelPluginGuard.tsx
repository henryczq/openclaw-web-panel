import { Button, Card, Space, Typography } from 'antd';
import type { ReactNode } from 'react';

export type ChannelEnabledDefaultOptions = {
  pluginInstalled?: boolean;
  pluginEnabled?: boolean;
};

export type ChannelPluginGuardProps = {
  pluginInstalled?: boolean;
  pluginEnabled?: boolean;
  pluginName?: string;
  adminUrl?: string;
  onOpenChannelPlugins?: () => void;
};

type ChannelPluginAvailability = 'ready' | 'not-installed' | 'disabled';

function getChannelPluginAvailability(
  props: ChannelPluginGuardProps | ChannelEnabledDefaultOptions,
): ChannelPluginAvailability {
  if (props.pluginInstalled === false) {
    return 'not-installed';
  }

  if (props.pluginEnabled === false) {
    return 'disabled';
  }

  return 'ready';
}

function getChannelPluginActionText(props: ChannelPluginGuardProps): string {
  return getChannelPluginAvailability(props) === 'not-installed'
    ? '\u524d\u5f80\u63d2\u4ef6\u7ba1\u7406 / \u6e20\u9053\u63d2\u4ef6\u5b89\u88c5'
    : '\u524d\u5f80\u63d2\u4ef6\u7ba1\u7406 / \u6e20\u9053\u63d2\u4ef6\u542f\u7528';
}

function getChannelPluginPageBlockTitle(props: ChannelPluginGuardProps): string {
  return getChannelPluginAvailability(props) === 'not-installed'
    ? '\u8bf7\u5148\u5b89\u88c5\u5bf9\u5e94\u6e20\u9053\u63d2\u4ef6'
    : '\u8bf7\u5148\u542f\u7528\u5bf9\u5e94\u6e20\u9053\u63d2\u4ef6';
}

function getChannelPluginPageBlockDescription(props: ChannelPluginGuardProps): string {
  const availability = getChannelPluginAvailability(props);
  const pluginLabel = props.pluginName
    ? `${props.pluginName}\u63d2\u4ef6`
    : '\u5bf9\u5e94\u6e20\u9053\u63d2\u4ef6';

  return availability === 'not-installed'
    ? `${pluginLabel}\u5c1a\u672a\u5b89\u88c5\uff0c\u5f53\u524d\u9875\u9762\u5df2\u7f6e\u7070\u4e14\u4e0d\u53ef\u64cd\u4f5c\u3002\u8bf7\u5148\u5b89\u88c5\u5bf9\u5e94\u6e20\u9053\u63d2\u4ef6\uff0c\u5b89\u88c5\u5b8c\u6210\u540e\u518d\u56de\u5230\u8fd9\u91cc\u914d\u7f6e\u3002`
    : `${pluginLabel}\u5f53\u524d\u5df2\u88ab\u7981\u7528\uff0c\u5f53\u524d\u9875\u9762\u5df2\u7f6e\u7070\u4e14\u4e0d\u53ef\u64cd\u4f5c\u3002\u8bf7\u5148\u5230\u201c\u63d2\u4ef6\u7ba1\u7406 / \u6e20\u9053\u63d2\u4ef6\u201d\u542f\u7528\u540e\u518d\u56de\u5230\u8fd9\u91cc\u914d\u7f6e\u3002`;
}

export function isChannelPluginReady(
  props: ChannelPluginGuardProps | ChannelEnabledDefaultOptions,
): boolean {
  return getChannelPluginAvailability(props) === 'ready';
}

export function resolveChannelEnabledValue(
  enabled: boolean | undefined,
  pluginInstalled?: boolean,
  pluginEnabled?: boolean,
): boolean {
  if (typeof enabled === 'boolean') {
    return enabled;
  }

  return isChannelPluginReady({ pluginInstalled, pluginEnabled });
}

export function ChannelPluginBlockOverlay({
  children,
  minHeight = 280,
  ...props
}: ChannelPluginGuardProps & {
  children: ReactNode;
  minHeight?: number;
}) {
  if (isChannelPluginReady(props)) {
    return <>{children}</>;
  }

  return (
    <div style={{ position: 'relative', minHeight }}>
      <div
        aria-hidden
        style={{
          opacity: 0.4,
          filter: 'grayscale(1)',
          pointerEvents: 'none',
          userSelect: 'none',
        }}
      >
        {children}
      </div>

      <div
        style={{
          position: 'absolute',
          inset: 0,
          display: 'flex',
          alignItems: 'flex-start',
          justifyContent: 'center',
          padding: '24px 24px 24px',
          background: 'rgba(255, 255, 255, 0.45)',
        }}
      >
        <Card
          size="small"
          style={{
            width: '100%',
            maxWidth: 680,
            marginTop: 8,
            borderColor: '#ffd591',
            boxShadow: '0 8px 24px rgba(0, 0, 0, 0.08)',
          }}
        >
          <Space direction="vertical" size={10} style={{ width: '100%' }}>
            <Typography.Title level={5} style={{ margin: 0 }}>
              {getChannelPluginPageBlockTitle(props)}
            </Typography.Title>
            <Typography.Text type="secondary">
              {getChannelPluginPageBlockDescription(props)}
            </Typography.Text>
            {props.onOpenChannelPlugins ? (
              <Button type="primary" onClick={props.onOpenChannelPlugins} style={{ alignSelf: 'flex-start' }}>
                {getChannelPluginActionText(props)}
              </Button>
            ) : null}
          </Space>
        </Card>
      </div>
    </div>
  );
}

export function getChannelPluginBlockedLabel(props: ChannelPluginGuardProps): string {
  const availability = getChannelPluginAvailability(props);
  if (availability === 'not-installed') {
    return '\u6e20\u9053\u63d2\u4ef6\u672a\u5b89\u88c5';
  }

  if (availability === 'disabled') {
    return '\u6e20\u9053\u63d2\u4ef6\u5df2\u7981\u7528';
  }

  return '\u542f\u7528\u6e20\u9053';
}

export function getChannelPluginBlockedContent(props: ChannelPluginGuardProps): ReactNode {
  const availability = getChannelPluginAvailability(props);
  if (availability === 'ready') {
    return null;
  }

  return (
    <Typography.Text type="secondary">
      {availability === 'not-installed'
        ? '\u8bf7\u5148\u5b89\u88c5\u5bf9\u5e94\u6e20\u9053\u63d2\u4ef6\uff0c\u5b89\u88c5\u5b8c\u6210\u540e\u8fd9\u91cc\u624d\u4f1a\u663e\u793a\u201c\u542f\u7528\u6e20\u9053\u201d\u3002'
        : '\u8bf7\u5148\u5230\u201c\u63d2\u4ef6\u7ba1\u7406 / \u6e20\u9053\u63d2\u4ef6\u201d\u542f\u7528\u63d2\u4ef6\uff0c\u542f\u7528\u540e\u8fd9\u91cc\u624d\u4f1a\u663e\u793a\u201c\u542f\u7528\u6e20\u9053\u201d\u3002'}
    </Typography.Text>
  );
}

export function buildChannelPluginRequiredExtra(
  baseExtra: ReactNode,
  props: ChannelPluginGuardProps,
): ReactNode {
  const availability = getChannelPluginAvailability(props);
  if (availability === 'ready') {
    return baseExtra;
  }

  const pluginLabel = props.pluginName
    ? `${props.pluginName}\u63d2\u4ef6`
    : '\u5bf9\u5e94\u6e20\u9053\u63d2\u4ef6';
  const hintText = availability === 'not-installed'
    ? `\u672a\u5b89\u88c5${pluginLabel}\u65f6\uff0c\u8fd9\u91cc\u4e0d\u4f1a\u663e\u793a\u201c\u542f\u7528\u6e20\u9053\u201d\u3002\u5982\u9700\u542f\u7528\uff0c\u8bf7\u5148\u5230\u201c\u63d2\u4ef6\u7ba1\u7406 / \u6e20\u9053\u63d2\u4ef6\u201d\u5b89\u88c5\u3002`
    : `${pluginLabel}\u5f53\u524d\u5df2\u88ab\u7981\u7528\uff0c\u8fd9\u91cc\u4e0d\u4f1a\u663e\u793a\u201c\u542f\u7528\u6e20\u9053\u201d\u3002\u5982\u9700\u542f\u7528\uff0c\u8bf7\u5148\u5230\u201c\u63d2\u4ef6\u7ba1\u7406 / \u6e20\u9053\u63d2\u4ef6\u201d\u542f\u7528\u3002`;

  const actionText = getChannelPluginActionText(props);

  const installHint = (
    <Space direction="vertical" size={4}>
      <Typography.Text type="warning">{hintText}</Typography.Text>
      {props.onOpenChannelPlugins ? (
        <Button
          type="link"
          size="small"
          style={{ padding: 0, height: 'auto', alignSelf: 'flex-start' }}
          onClick={props.onOpenChannelPlugins}
        >
          {actionText}
        </Button>
      ) : null}
    </Space>
  );

  if (!baseExtra) {
    return installHint;
  }

  return (
    <Space direction="vertical" size={4}>
      <div>{baseExtra}</div>
      {installHint}
    </Space>
  );
}

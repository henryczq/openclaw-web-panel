import { Col, Form, Input, InputNumber, Row, Select, Switch } from 'antd';
import type { PolicyOptionGroup } from '@openclaw-web-panel/admin-contract';
import { FEISHU_FIELD_DESCRIPTIONS, getFeishuPolicyOptions } from './feishuFieldConfig.js';
import { renderDescribedSelectOption } from '../shared/describedSelect.js';
import {
  buildChannelPluginRequiredExtra,
  getChannelPluginBlockedContent,
  getChannelPluginBlockedLabel,
  isChannelPluginReady,
} from '../../pages/channels/shared/channelPluginGuard.js';

export function FeishuConfigFields({
  policyOptions,
  includeIdentity = true,
  pluginInstalled,
  pluginEnabled,
  pluginName,
  onOpenChannelPlugins,
}: {
  policyOptions: PolicyOptionGroup;
  includeIdentity?: boolean;
  pluginInstalled?: boolean;
  pluginEnabled?: boolean;
  pluginName?: string;
  onOpenChannelPlugins?: () => void;
}) {
  return (
    <>
      <Row gutter={16}>
        <Col span={12}>
          {isChannelPluginReady({ pluginInstalled, pluginEnabled }) ? (
            <Form.Item
              name="enabled"
              label="启用"
              valuePropName="checked"
              extra={buildChannelPluginRequiredExtra(FEISHU_FIELD_DESCRIPTIONS.enabled, {
                pluginInstalled,
                pluginName,
                onOpenChannelPlugins,
              })}
            >
              <Switch disabled={pluginInstalled === false} />
            </Form.Item>
          ) : (
            <Form.Item
              label={getChannelPluginBlockedLabel({
                pluginInstalled,
                pluginEnabled,
                pluginName,
                onOpenChannelPlugins,
              })}
              extra={buildChannelPluginRequiredExtra(null, {
                pluginInstalled,
                pluginEnabled,
                pluginName,
                onOpenChannelPlugins,
              })}
            >
              {getChannelPluginBlockedContent({
                pluginInstalled,
                pluginEnabled,
                pluginName,
                onOpenChannelPlugins,
              })}
            </Form.Item>
          )}
        </Col>
        <Col span={12}>
          <Form.Item name="botName" label="显示名称" extra={FEISHU_FIELD_DESCRIPTIONS.botName}>
            <Input placeholder="例如：工作机器人 / 客服机器人" />
          </Form.Item>
        </Col>
      </Row>

      {includeIdentity ? (
        <Row gutter={16}>
          <Col span={12}>
            <Form.Item name="appId" label="App ID" extra={FEISHU_FIELD_DESCRIPTIONS.appId}>
              <Input placeholder="例如: cli_xxx" />
            </Form.Item>
          </Col>
          <Col span={12}>
            <Form.Item name="appSecret" label="App Secret" extra={FEISHU_FIELD_DESCRIPTIONS.appSecret}>
              <Input.Password />
            </Form.Item>
          </Col>
        </Row>
      ) : null}

      <Row gutter={16}>
        <Col span={12}>
          <Form.Item name="domain" label="域名" extra={FEISHU_FIELD_DESCRIPTIONS.domain}>
            <Input placeholder="feishu 或 lark" />
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item name="connectionMode" label="连接方式" extra={FEISHU_FIELD_DESCRIPTIONS.connectionMode}>
            <Select
              options={getFeishuPolicyOptions('connectionMode', policyOptions.connectionMode)}
              optionRender={renderDescribedSelectOption}
            />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={12}>
          <Form.Item name="dmPolicy" label="私聊策略" extra={FEISHU_FIELD_DESCRIPTIONS.dmPolicy}>
            <Select
              options={getFeishuPolicyOptions('dmPolicy', policyOptions.dmPolicy)}
              optionRender={renderDescribedSelectOption}
            />
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item name="groupPolicy" label="群聊策略" extra={FEISHU_FIELD_DESCRIPTIONS.groupPolicy}>
            <Select
              options={getFeishuPolicyOptions('groupPolicy', policyOptions.groupPolicy)}
              optionRender={renderDescribedSelectOption}
            />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={12}>
          <Form.Item name="replyMode" label="回复模式" extra={FEISHU_FIELD_DESCRIPTIONS.replyMode}>
            <Select
              options={getFeishuPolicyOptions('replyMode', policyOptions.replyMode)}
              optionRender={renderDescribedSelectOption}
            />
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item name="chunkMode" label="分块模式" extra={FEISHU_FIELD_DESCRIPTIONS.chunkMode}>
            <Select
              options={getFeishuPolicyOptions('chunkMode', policyOptions.chunkMode)}
              optionRender={renderDescribedSelectOption}
            />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={12}>
          <Form.Item
            name="threadSession"
            label="独立线程会话"
            valuePropName="checked"
            extra={FEISHU_FIELD_DESCRIPTIONS.threadSession}
          >
            <Switch />
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item
            name="requireMention"
            label="群内必须 @ 才回复"
            valuePropName="checked"
            extra={FEISHU_FIELD_DESCRIPTIONS.requireMention}
          >
            <Switch />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={12}>
          <Form.Item
            name="streaming"
            label="启用流式回复"
            valuePropName="checked"
            extra={FEISHU_FIELD_DESCRIPTIONS.streaming}
          >
            <Switch />
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item
            name="blockStreaming"
            label="块级流式输出"
            valuePropName="checked"
            extra={FEISHU_FIELD_DESCRIPTIONS.blockStreaming}
          >
            <Switch />
          </Form.Item>
        </Col>
      </Row>

      <Row gutter={16}>
        <Col span={12}>
          <Form.Item name="historyLimit" label="历史消息条数">
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item name="mediaMaxMb" label="媒体上限(MB)">
            <InputNumber min={1} style={{ width: '100%' }} />
          </Form.Item>
        </Col>
      </Row>

      <Form.Item
        name="configWrites"
        label="允许配置写入"
        valuePropName="checked"
        extra={FEISHU_FIELD_DESCRIPTIONS.configWrites}
      >
        <Switch />
      </Form.Item>
      <Form.Item name="allowFrom" label="私聊允许名单" extra={FEISHU_FIELD_DESCRIPTIONS.allowFrom}>
        <Input.TextArea autoSize={{ minRows: 2, maxRows: 5 }} placeholder="每行一个用户 ID，或使用 *" />
      </Form.Item>
      <Form.Item name="groupAllowFrom" label="群聊允许名单" extra={FEISHU_FIELD_DESCRIPTIONS.groupAllowFrom}>
        <Input.TextArea autoSize={{ minRows: 2, maxRows: 5 }} placeholder="每行一个群 ID" />
      </Form.Item>
    </>
  );
}

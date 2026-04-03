import type { PolicyOptionGroup } from '@openclaw-web-panel/admin-contract';
import { Col, Form, Input, Row, Select } from 'antd';
import { buildDescribedSelectOptions, renderDescribedSelectOption } from '../shared/describedSelect.js';

const BOOLEAN_MODE_OPTIONS = buildDescribedSelectOptions([
  {
    value: 'inherit',
    label: '继承默认',
    description: '不在当前群组规则里写死，继续沿用账号层或上层默认配置。',
  },
  {
    value: 'true',
    label: '开启',
    description: '明确写入 true，覆盖上层配置。',
  },
  {
    value: 'false',
    label: '关闭',
    description: '明确写入 false，覆盖上层配置。',
  },
]);

export function FeishuGroupConfigFields({
  policyOptions,
  hideGroupId = false,
}: {
  policyOptions: PolicyOptionGroup;
  hideGroupId?: boolean;
}) {
  return (
    <>
      {hideGroupId ? null : (
        <Form.Item
          name="groupId"
          label="群组 ID"
          rules={[{ required: true, message: '请输入群组 ID' }]}
          extra="填写飞书群 chat_id，例如 oc_xxx；群组默认配置使用 *。"
        >
          <Input placeholder="例如: oc_xxx 或 *" />
        </Form.Item>
      )}

      <Row gutter={16}>
        <Col span={12}>
          <Form.Item
            name="enabledMode"
            label="规则启用状态"
            initialValue="inherit"
            extra="用于当前群或群组默认规则的启停控制。"
          >
            <Select options={BOOLEAN_MODE_OPTIONS} optionRender={renderDescribedSelectOption} />
          </Form.Item>
        </Col>
        <Col span={12}>
          <Form.Item
            name="requireMentionMode"
            label="是否必须 @"
            initialValue="inherit"
            extra="优先级是具体群 > * 默认群组配置 > 外层 requireMention。"
          >
            <Select options={BOOLEAN_MODE_OPTIONS} optionRender={renderDescribedSelectOption} />
          </Form.Item>
        </Col>
      </Row>

      <Form.Item
        name="groupPolicy"
        label="群组发送者策略"
        extra="控制在该群内哪些发送者可以触发机器人；留空时继承账号层 groupPolicy。"
      >
        <Select
          allowClear
          placeholder="继承账号群组策略"
          options={policyOptions.groupPolicy}
          optionRender={renderDescribedSelectOption}
        />
      </Form.Item>

      <Form.Item
        name="allowFrom"
        label="群内发送者白名单"
        extra="填写用户 open_id，一行一个；会与外层 groupAllowFrom 一起参与判断。"
      >
        <Input.TextArea autoSize={{ minRows: 3, maxRows: 6 }} placeholder="例如:\nou_xxx\nou_yyy" />
      </Form.Item>

      <Form.Item
        name="systemPrompt"
        label="群组系统提示词（System Prompt）"
        extra="openclaw-lark 支持群组级系统提示词（systemPrompt）；留空时继承默认行为。"
      >
        <Input.TextArea autoSize={{ minRows: 4, maxRows: 8 }} placeholder="可选：为该群或默认群组设置额外提示词" />
      </Form.Item>
    </>
  );
}

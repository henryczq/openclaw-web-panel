import { Button, Drawer, Form, Input, type FormInstance } from 'antd';
import type { FeishuAccount, PolicyOptionGroup } from '@openclaw-web-panel/admin-contract';
import { FeishuConfigFields } from './FeishuConfigFields.js';
import type { FeishuAccountEditorFormValues } from './feishuFormUtils.js';

export function FeishuAccountEditorDrawer({
  form,
  editing,
  open,
  policyOptions,
  onClose,
  onSave,
}: {
  form: FormInstance<FeishuAccountEditorFormValues>;
  editing: FeishuAccount | null;
  open: boolean;
  policyOptions: PolicyOptionGroup;
  onClose: () => void;
  onSave: () => void;
}) {
  return (
    <Drawer
      title={editing ? `编辑账号 ${editing.accountId}` : '新增飞书账号'}
      width={560}
      open={open}
      onClose={onClose}
      extra={(
        <Button type="primary" onClick={onSave}>
          保存
        </Button>
      )}
    >
      <Form form={form} layout="vertical">
        <Form.Item name="accountId" label="账号 ID" rules={[{ required: true, message: '请输入账号 ID' }]}>
          <Input disabled={Boolean(editing)} placeholder="例如: work" />
        </Form.Item>
        <FeishuConfigFields policyOptions={policyOptions} />
      </Form>
    </Drawer>
  );
}

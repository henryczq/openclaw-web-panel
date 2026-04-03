import { Button, Drawer, Form, type FormInstance } from 'antd';
import type { FeishuGroupRecord, PolicyOptionGroup } from '@openclaw-web-panel/admin-contract';
import { FeishuGroupConfigFields } from './FeishuGroupConfigFields.js';
import type { FeishuGroupRuleFormValues } from './feishuGroupOverrideUtils.js';

export function FeishuGroupRuleDrawer({
  form,
  editing,
  editingDefault,
  open,
  policyOptions,
  onClose,
  onSave,
}: {
  form: FormInstance<FeishuGroupRuleFormValues>;
  editing: FeishuGroupRecord | null;
  editingDefault: boolean;
  open: boolean;
  policyOptions: PolicyOptionGroup;
  onClose: () => void;
  onSave: () => void;
}) {
  return (
    <Drawer
      title={
        editingDefault
          ? '编辑群组默认配置 (*)'
          : editing
            ? `编辑群组规则 ${editing.groupId}`
            : '新增指定群规则'
      }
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
        <FeishuGroupConfigFields policyOptions={policyOptions} hideGroupId={editingDefault} />
      </Form>
    </Drawer>
  );
}

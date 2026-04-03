import { Alert, Form, Input, Modal, Select, Typography } from 'antd';
import type { FormInstance } from 'antd';
import { PEER_META, RULE_OPTIONS } from './constants.js';
import type {
  RouteAccountSelection,
  RouteFormValues,
  RouteWorkspaceBinding,
  RuleKind,
} from './types.js';
import { getWorkspaceDisplay } from './utils.js';

const { Paragraph, Text } = Typography;

export function RouteWorkspaceRouteModal({
  editingBinding,
  currentRuleKind,
  routeModalOpen,
  onSave,
  onCancel,
  populateRouteForm,
  savingRoute,
  routeForm,
  stateChannels,
  accountOptions,
  agentOptions,
  watchedAccountSelection,
  selectedAgent,
  routePreview,
  currentPeerKind,
  draftAccountMode,
}: {
  editingBinding: RouteWorkspaceBinding | null;
  currentRuleKind: RuleKind;
  routeModalOpen: boolean;
  onSave: () => void;
  onCancel: () => void;
  populateRouteForm: (binding: RouteWorkspaceBinding | null) => void;
  savingRoute: boolean;
  routeForm: FormInstance<RouteFormValues>;
  stateChannels: string[];
  accountOptions: Array<{ value: RouteAccountSelection; label: string }>;
  agentOptions: Array<{ value: string; label: string }>;
  watchedAccountSelection?: RouteAccountSelection;
  selectedAgent: {
    exists?: boolean;
    workspace?: string;
    effectiveWorkspace?: string;
    workspaceSource?: 'default' | 'explicit' | 'runtime';
  } | null;
  routePreview: string;
  currentPeerKind: 'direct' | 'group' | 'channel' | null | undefined;
  draftAccountMode: 'default' | 'any' | 'named';
}) {
  return (
    <Modal
      title={editingBinding ? '编辑路由规则' : currentRuleKind === 'account' ? '新增账号默认路由' : '新增特殊对象路由'}
      open={routeModalOpen}
      onOk={onSave}
      onCancel={onCancel}
      afterOpenChange={(open) => {
        if (open) {
          populateRouteForm(editingBinding);
        }
      }}
      confirmLoading={savingRoute}
      width={760}
      destroyOnClose
    >
      <Form form={routeForm} layout="vertical" preserve={false}>
        <Alert
          type={currentRuleKind === 'account' ? 'info' : 'warning'}
          showIcon
          style={{ marginBottom: 16 }}
          message={RULE_OPTIONS.find((item) => item.value === currentRuleKind)?.label}
          description={RULE_OPTIONS.find((item) => item.value === currentRuleKind)?.description}
        />

        {editingBinding?.accountMode === 'default' && editingBinding.accountSpecified === false ? (
          <Alert
            type="info"
            showIcon
            style={{ marginBottom: 16 }}
            message="这是旧格式规则"
            description="原配置里没有显式 accountId，但当前按 default 账号生效。保存后会自动整理成更明确的 default 写法。"
          />
        ) : null}

        <Form.Item name="ruleKind" label="规则类型" rules={[{ required: true, message: '请选择规则类型' }]}>
          <Select options={RULE_OPTIONS.map((item) => ({ value: item.value, label: item.label }))} />
        </Form.Item>

        <Form.Item name="channelId" label="渠道" rules={[{ required: true, message: '请选择渠道' }]}>
          <Select
            showSearch
            optionFilterProp="label"
            placeholder={stateChannels.length > 0 ? '请选择渠道' : '当前暂无已配置渠道'}
            options={stateChannels.map((item) => ({ value: item, label: item }))}
            disabled={stateChannels.length === 0}
          />
        </Form.Item>

        <Form.Item
          name="accountSelection"
          label="账号"
          rules={[{ required: true, message: '请选择账号' }]}
          extra={
            currentRuleKind === 'account'
              ? '通常先为每个账号配置默认去向，只有需要高级通配时才使用全部账号。'
              : '通常选择具体账号，只有确实要跨账号生效时才使用全部账号。'
          }
        >
          <Select showSearch optionFilterProp="label" placeholder="请选择账号" options={accountOptions} />
        </Form.Item>

        {watchedAccountSelection === 'custom' ? (
          <Form.Item name="accountId" label="自定义账号 ID" rules={[{ required: true, message: '请输入账号 ID' }]}>
            <Input placeholder="例如：work / support / gzh" />
          </Form.Item>
        ) : null}

        {currentPeerKind ? (
          <Form.Item
            name="peerId"
            label={PEER_META[currentPeerKind].inputLabel}
            rules={[{ required: true, message: `请输入${PEER_META[currentPeerKind].inputLabel}` }]}
          >
            <Input placeholder={PEER_META[currentPeerKind].placeholder} />
          </Form.Item>
        ) : null}

        <Form.Item name="agentId" label="目标代理（Agent）" rules={[{ required: true, message: '请选择目标代理（Agent）' }]}>
          <Select showSearch optionFilterProp="label" placeholder="请选择目标代理（Agent）" options={agentOptions} />
        </Form.Item>

        <Alert
          type={selectedAgent?.exists === false ? 'warning' : 'success'}
          showIcon
          style={{ marginBottom: 16 }}
          message={routePreview}
          description={(
            <div>
              <Paragraph style={{ marginBottom: 6 }}>
                工作空间：<Text code>{selectedAgent ? getWorkspaceDisplay(selectedAgent) : '待选择代理'}</Text>
              </Paragraph>
              <Paragraph style={{ marginBottom: 0 }}>
                {currentPeerKind
                  ? '命中后会覆盖所属账号的默认路由。'
                  : draftAccountMode === 'any'
                    ? '这是高级通配默认路由，会对当前渠道下的所有账号生效。'
                    : '这是该账号收到消息时的默认去向。'}
              </Paragraph>
            </div>
          )}
        />

        {selectedAgent?.exists === false ? (
          <Alert
            type="warning"
            showIcon
            message="当前代理还没有在 agents.list 中正式存在"
            description="建议先回到代理工作空间面板，补齐名称和工作空间后再继续。"
          />
        ) : null}
      </Form>
    </Modal>
  );
}

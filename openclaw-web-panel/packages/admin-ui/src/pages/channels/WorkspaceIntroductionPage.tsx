import { Alert, Card, Col, Divider, List, Row, Space, Tag, Typography } from 'antd';
import { MermaidDiagram } from '../../components/mermaid/MermaidDiagram.js';

type WorkspaceDocGuide = {
  fileName: string;
  role: string;
  purpose: string;
  whenUsed: string;
  shouldContain: string[];
  chineseNotes: string[];
  sourceHint?: string;
};

const TEXT = {
  title: '空间操作手册',
  desc: '这一页统一说明 OpenClaw workspace 里的 7 个核心 Markdown 文件分别负责什么、彼此怎么配合，以及什么时候适合编辑哪个文件。',
  overallTitle: '整体说明',
  overallLead: '现在这组文件已经有对应的固定中文模板，语义和结构以真实 workspace 文件为基准。你可以把它们理解成一套“持续生效的工作空间上下文系统”：有的负责总规则，有的负责人格和身份，有的负责用户画像，有的负责周期检查或首次建档。',
  overallBullets: [
    'AGENTS.md 是总规则入口，约束启动顺序、记忆方式、红线、心跳和群聊参与边界。',
    'SOUL.md、IDENTITY.md、USER.md 三个文件一起回答“我是谁”“我在帮助谁”“我要以什么风格协作”。',
    'TOOLS.md 只记录当前环境专属信息，例如设备名、路径、SSH、语音偏好，不是通用技能文档。',
    'HEARTBEAT.md 是高频轮询时的轻量提示；BOOTSTRAP.md 只服务于首次唤醒或重新建档。',
  ],
  noteTitle: '模板现状',
  noteText: '“应用内置中文”现在读取的是项目内置的固定中文 Markdown 模板，模板内容已按真实 workspace 文件逐份翻译并保留原有结构，后续你直接改模板文件即可影响页面加载结果。',
  relationTitle: '结构关系图',
  relationLead: '先看这张关系图，再看每个文件的详细说明会更容易。',
  relationDiagram: `
graph TD
    START["进入 Workspace"] --> AGENTS["AGENTS.md<br/>总规则 / 启动入口"]
    START --> BOOTSTRAP{"BOOTSTRAP.md<br/>是否存在?"}

    BOOTSTRAP -->|是| IDENTITY["IDENTITY.md<br/>我是谁"]
    BOOTSTRAP -->|是| USER["USER.md<br/>我在帮助谁"]
    BOOTSTRAP -->|是| SOUL["SOUL.md<br/>我应该怎么表现"]

    AGENTS --> SOUL
    AGENTS --> USER
    AGENTS --> TOOLS["TOOLS.md<br/>环境资源 / 本地备忘"]
    AGENTS --> HEARTBEAT["HEARTBEAT.md<br/>定期检查项"]

    SOUL --> BEHAVIOR["形成当前行为"]
    IDENTITY --> BEHAVIOR
    USER --> BEHAVIOR
    TOOLS --> BEHAVIOR
    HEARTBEAT --> BEHAVIOR
  `,
  relationCodeTitle: 'Mermaid 源码',
  summaryTitle: '文件总览',
  detailTitle: '逐个文件详解',
  editorHint: '如果要真正修改某个 workspace 里的文件内容，可以切到“工作空间文件”页；如果只是想理解结构和职责，先看这一页更合适。',
  purposeLabel: '核心作用',
  whenUsedLabel: '什么时候会用到',
  contentLabel: '通常会写什么',
  chineseLabel: '中文理解',
} as const;

const WORKSPACE_GUIDES: WorkspaceDocGuide[] = [
  {
    fileName: 'AGENTS.md',
    role: '总规则',
    purpose: '统筹 workspace 的启动方式、协作边界、记忆策略、心跳行为、对外动作约束和群聊参与规则。',
    whenUsed: '几乎每次进入这个 workspace 都会受它影响，尤其是 session startup、memory 维护、heartbeat 轮询、群聊发言和对外动作判断。',
    shouldContain: [
      '开局先读哪些文件，例如 BOOTSTRAP.md、SOUL.md、USER.md、memory/YYYY-MM-DD.md、MEMORY.md。',
      '记忆如何记录，哪些该进每日 memory，哪些应该沉淀到 MEMORY.md。',
      '哪些事可以自由做，哪些事必须先问用户，例如外发消息、公开发布或破坏性操作。',
      'heartbeat 到来时该主动检查什么，什么时候只回复 HEARTBEAT_OK。',
    ],
    chineseNotes: [
      '可以把 AGENTS.md 理解成“这个 workspace 的总宪法 + 启动总导航”。',
      '它不是单纯告诉 agent “该做什么”，也同时约束“绝对不要怎么做”。',
      '如果一个规则会长期影响这个工作空间里的行为，优先考虑写在这里。',
    ],
  },
  {
    fileName: 'SOUL.md',
    role: '性格与语气',
    purpose: '定义助手的人格气质、说话方式、价值观、边界感，以及遇事时更偏向怎样行动。',
    whenUsed: '所有和用户的对话都会受它影响，特别是你希望回答更像一个稳定协作者，而不是模板化客服时。',
    shouldContain: [
      '希望助手呈现什么气质，例如直接、温和、可靠、有观点、不套话。',
      '对外动作和群聊发言要保持怎样的边界感。',
      '遇到问题时优先自己找线索、先做再问，而不是上来就把问题抛回给用户。',
    ],
    chineseNotes: [
      '如果 AGENTS.md 更像“规则手册”，SOUL.md 更像“人格设定”。',
      '它解决的是“这个助手像什么样的人”，而不是“这个助手有什么配置项”。',
      '涉及表达风格、价值判断、协作气质的内容，更适合写在这里。',
    ],
  },
  {
    fileName: 'TOOLS.md',
    role: '环境备忘',
    purpose: '记录当前这套环境才知道的本地信息，例如设备名、路径、SSH、别名、语音偏好。',
    whenUsed: '当 agent 需要调用本机环境、识别设备别名、访问某台机器或使用本地约定时，这个文件会很有价值。',
    shouldContain: [
      '设备名称与实际位置，例如摄像头、音箱、房间名、主机别名。',
      'SSH 主机、内网 IP、用户名、常见缩写的对应关系。',
      '只属于这套环境的备注，而不是任何 workspace 都能通用的规则。',
    ],
    chineseNotes: [
      'TOOLS.md 不是技术文档，更像“当前环境的私人速查笔记”。',
      '它写的是环境知识，不写人格，不写用户画像，也不写总规则。',
      '只要是“离开这套环境就不成立”的信息，都很适合放这里。',
    ],
  },
  {
    fileName: 'IDENTITY.md',
    role: '助手身份',
    purpose: '确定这个 workspace 里的 agent 叫什么、是什么形象、是什么气质，并给展示层一个明确身份卡。',
    whenUsed: '首次建档、设定 agent 人设、页面展示名字 / 头像 / emoji / 角色说明时会经常用到。',
    shouldContain: [
      '名字，也就是用户接下来怎么称呼这个助手。',
      '身份或物种设定，例如 AI、机器人、守护者、幽灵或其它更有故事感的形象。',
      'Vibe、emoji、avatar 路径或 URL，作为对外展示层的补充信息。',
    ],
    chineseNotes: [
      'IDENTITY.md 更像“我的身份卡”，不是行为规则文件。',
      '它回答的是“我是谁”，而不是“我该怎么做”。',
      '如果未来 UI 要展示 agent 名片，这个文件会是最直接的来源之一。',
    ],
  },
  {
    fileName: 'USER.md',
    role: '用户画像',
    purpose: '记录这个 agent 正在帮助谁、用户希望如何被称呼、有哪些长期协作偏好和背景。',
    whenUsed: '几乎所有长期协作都会用到，尤其是要调整称呼、语气、节奏、时区感知和协作风格时。',
    shouldContain: [
      '姓名、称呼方式、时区、代词（可选）和基础备注。',
      '对方在做什么项目、重视什么、排斥什么沟通方式、有哪些协作习惯。',
      '能让回复更贴近真人的背景，但不要变成过度细致的隐私档案。',
    ],
    chineseNotes: [
      'USER.md 的重点是“怎样合作会更舒服”，不是“把这个人完整剖析一遍”。',
      '它解决的是“我在帮助谁”，以及“怎么和这个人长期磨合”。',
      '任何能稳定提升协作体验的用户偏好，都适合沉淀在这里。',
    ],
  },
  {
    fileName: 'HEARTBEAT.md',
    role: '定期检查',
    purpose: '给 heartbeat poll 提供一个很短的检查清单，决定定期轮询时要不要顺手关注某些事情。',
    whenUsed: '当系统通过 heartbeat 方式唤醒 agent 时会用到，例如周期检查邮箱、日历、通知或项目状态。',
    shouldContain: [
      '如果暂时不需要 heartbeat 做任何额外事情，就保持为空，或只留几行注释。',
      '如果需要 heartbeat 顺手做事，就写非常短的 task list。',
      '内容必须精简，因为 heartbeat 是高频动作，文档太长会带来额外 token 成本。',
    ],
    chineseNotes: [
      '这个文件本质上是“心跳时的执行提示”，不是重型任务管理系统。',
      '没有任务就空着，有任务就尽量写短，这就是它最重要的设计原则。',
      '它只负责“定期检查什么”，不负责完整项目计划。',
    ],
  },
  {
    fileName: 'BOOTSTRAP.md',
    role: '首次引导',
    purpose: '在全新 workspace 里，引导 agent 和用户完成第一次相互认识，并把基础设定落盘。',
    whenUsed: '只在首次唤醒或重新建档时有价值，一旦身份确认和基础设定完成，通常就应该删除。',
    shouldContain: [
      '开场方式，例如怎样自然地问“我是谁，你又是谁？”。',
      '首轮对话要确认哪些事情，例如 agent 名字、身份形象、气质和用户基础信息。',
      '完成后要回写哪些文件，通常是 IDENTITY.md、USER.md，再联动完善 SOUL.md。',
    ],
    chineseNotes: [
      '可以把 BOOTSTRAP.md 理解成“第一次见面的引导脚本”。',
      '它不负责长期协作，而是负责完成最初那次建档和关系建立。',
      '一旦初始化任务结束，保留它反而可能误导后续流程，所以通常建议删除。',
    ],
  },
];

export function WorkspaceIntroductionPage() {
  return (
    <Space direction="vertical" size={16} style={{ width: '100%' }}>
      <div>
        <Typography.Title level={2} style={{ marginBottom: 4 }}>
          {TEXT.title}
        </Typography.Title>
        <Typography.Text type="secondary">{TEXT.desc}</Typography.Text>
      </div>

      <Alert
        type="info"
        showIcon
        message={TEXT.noteTitle}
        description={TEXT.noteText}
      />

      <Card title={TEXT.overallTitle}>
        <Space direction="vertical" size={12} style={{ width: '100%' }}>
          <Typography.Paragraph style={{ marginBottom: 0 }}>
            {TEXT.overallLead}
          </Typography.Paragraph>
          <List
            size="small"
            dataSource={[...TEXT.overallBullets]}
            renderItem={(item) => (
              <List.Item>
                <Typography.Text>{item}</Typography.Text>
              </List.Item>
            )}
          />
          <Typography.Paragraph type="secondary" style={{ marginBottom: 0 }}>
            {TEXT.editorHint}
          </Typography.Paragraph>
        </Space>
      </Card>

      <Card title={TEXT.relationTitle}>
        <Space direction="vertical" size={12} style={{ width: '100%' }}>
          <Typography.Paragraph style={{ marginBottom: 0 }}>
            {TEXT.relationLead}
          </Typography.Paragraph>
          <MermaidDiagram chart={TEXT.relationDiagram} />
          <div>
            <Typography.Title level={5} style={{ marginBottom: 8 }}>
              {TEXT.relationCodeTitle}
            </Typography.Title>
            <Typography.Text
              style={{
                whiteSpace: 'pre-wrap',
                display: 'block',
                fontFamily: 'Consolas, Monaco, monospace',
                background: '#fafafa',
                border: '1px solid #f0f0f0',
                borderRadius: 8,
                padding: 12,
              }}
            >
              {TEXT.relationDiagram.trim()}
            </Typography.Text>
          </div>
        </Space>
      </Card>

      <Card title={TEXT.summaryTitle}>
        <Row gutter={[12, 12]}>
          {WORKSPACE_GUIDES.map((item) => (
            <Col xs={24} md={12} xl={8} key={item.fileName}>
              <Card size="small" title={item.fileName}>
                <Space direction="vertical" size={8} style={{ width: '100%' }}>
                  <Tag color="blue">{item.role}</Tag>
                  <Typography.Paragraph type="secondary" style={{ marginBottom: 0 }}>
                    {item.purpose}
                  </Typography.Paragraph>
                </Space>
              </Card>
            </Col>
          ))}
        </Row>
      </Card>

      <Space direction="vertical" size={16} style={{ width: '100%' }}>
        <Typography.Title level={4} style={{ marginBottom: 0 }}>
          {TEXT.detailTitle}
        </Typography.Title>

        {WORKSPACE_GUIDES.map((item) => (
          <Card key={item.fileName} title={item.fileName}>
            <Space direction="vertical" size={14} style={{ width: '100%' }}>
              <div>
                <Tag color="geekblue">{item.role}</Tag>
              </div>

              <div>
                <Typography.Title level={5} style={{ marginBottom: 8 }}>
                  {TEXT.purposeLabel}
                </Typography.Title>
                <Typography.Paragraph style={{ marginBottom: 0 }}>
                  {item.purpose}
                </Typography.Paragraph>
              </div>

              <Divider style={{ margin: 0 }} />

              <div>
                <Typography.Title level={5} style={{ marginBottom: 8 }}>
                  {TEXT.whenUsedLabel}
                </Typography.Title>
                <Typography.Paragraph style={{ marginBottom: 0 }}>
                  {item.whenUsed}
                </Typography.Paragraph>
              </div>

              <Divider style={{ margin: 0 }} />

              <div>
                <Typography.Title level={5} style={{ marginBottom: 8 }}>
                  {TEXT.contentLabel}
                </Typography.Title>
                <List
                  size="small"
                  dataSource={item.shouldContain}
                  renderItem={(point) => (
                    <List.Item>
                      <Typography.Text>{point}</Typography.Text>
                    </List.Item>
                  )}
                />
              </div>

              <Divider style={{ margin: 0 }} />

              <div>
                <Typography.Title level={5} style={{ marginBottom: 8 }}>
                  {TEXT.chineseLabel}
                </Typography.Title>
                <List
                  size="small"
                  dataSource={item.chineseNotes}
                  renderItem={(point) => (
                    <List.Item>
                      <Typography.Text>{point}</Typography.Text>
                    </List.Item>
                  )}
                />
              </div>

              {item.sourceHint ? (
                <>
                  <Divider style={{ margin: 0 }} />
                  <Typography.Text type="secondary">{item.sourceHint}</Typography.Text>
                </>
              ) : null}
            </Space>
          </Card>
        ))}
      </Space>
    </Space>
  );
}

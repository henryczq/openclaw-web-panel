import type { WorkspaceDocFileName } from '@openclaw-web-panel/admin-contract';

export const WORKSPACE_DOC_FILE_ORDER: WorkspaceDocFileName[] = [
  'AGENTS.md',
  'SOUL.md',
  'TOOLS.md',
  'IDENTITY.md',
  'USER.md',
  'HEARTBEAT.md',
  'BOOTSTRAP.md',
];

export const WORKSPACE_DOC_META: Record<WorkspaceDocFileName, {
  title: string;
  purpose: string;
  tips: string[];
  angles: string[];
}> = {
  'AGENTS.md': {
    title: '总规则',
    purpose: '定义这个工作空间里最重要的行为规则、启动顺序、记忆方式、红线和协作边界，OpenClaw 会把它作为高优先级工作空间说明注入上下文。',
    tips: [
      '适合写启动顺序、禁止事项、协作规则、记忆维护约定。',
      '如果这里写了新的硬规则，后续每次会话都会优先受到它影响。',
      '这类文件通常会有多个章节，建议按章节拆开维护。',
    ],
    angles: ['会话启动', '长期规则', '安全边界', '主动心跳'],
  },
  'SOUL.md': {
    title: '人格与语气',
    purpose: '定义助手的性格、说话方式、价值观和边界感，系统提示会显式提醒模型“如果存在 SOUL.md，就要体现其中的人设与语气”。',
    tips: [
      '适合写气质、风格、原则、沟通偏好。',
      '如果你希望回答更像“一个人”而不是“一个工具”，这里最关键。',
    ],
    angles: ['个性', '边界', '语气'],
  },
  'TOOLS.md': {
    title: '本地工具备忘',
    purpose: '记录你自己环境里的工具、设备、SSH、语音、摄像头、命名规则等，不决定工具权限，但会影响助手怎么更快地调用你的环境。',
    tips: [
      '这里写的是“你这台机器/这套环境”的私有备忘，不是通用 skill 文档。',
      '适合写设备别名、路径约定、常用命令提示。',
    ],
    angles: ['设备映射', '命令提示', '环境约定'],
  },
  'IDENTITY.md': {
    title: '助手身份',
    purpose: '记录这个 workspace 对应助手是谁，包括名字、形象、气质、emoji、头像等，OpenClaw 也会用它来生成或更新助手身份（Agent identity）。',
    tips: [
      '适合维护助手名字、物种/角色、风格、头像路径。',
      '如果后续要在 UI 里展示助手设定，这个文件会是主要来源。',
    ],
    angles: ['名字', '角色', '风格', '头像'],
  },
  'USER.md': {
    title: '用户画像',
    purpose: '记录正在服务的用户是谁、怎么称呼、时区、习惯、偏好和长期背景，帮助助手在后续会话里更贴近真人协作。',
    tips: [
      '适合写称呼、时区、项目背景、禁忌、幽默点、协作习惯。',
      '这是“帮助得更贴身”的核心文件之一。',
    ],
    angles: ['基础信息', '协作偏好', '长期背景'],
  },
  'HEARTBEAT.md': {
    title: '心跳检查清单',
    purpose: '用于定义定时心跳时要检查什么；空着或只留注释时，可以减少心跳额外消耗。',
    tips: [
      '适合写周期性检查项，例如邮箱、日历、项目状态。',
      '保持内容简短，避免每次心跳都注入过多 token。',
    ],
    angles: ['检查任务', '触发策略'],
  },
  'BOOTSTRAP.md': {
    title: '首次启动引导',
    purpose: '新 workspace 初次唤醒时的引导脚本，帮助助手和用户一起确定身份、关系和基础设定。通常完成后会删除，不再长期保留。',
    tips: [
      '如果 setup 已完成，这个文件通常应该不存在。',
      '重新创建它，意味着你可能想重新做一轮“首次建档”。',
    ],
    angles: ['首次建档', '身份引导', '初始化流程'],
  },
};

export function getWorkspaceSourceLabel(source: string) {
  if (source === 'config-default') {
    return '默认配置';
  }
  if (source === 'config-agent') {
    return '代理显式配置（Agent）';
  }
  if (source === 'home-scan') {
    return '主目录扫描发现';
  }
  return source;
}

import fs from 'node:fs';
import path from 'node:path';
import type { ManualDocument, ManualSectionDocument } from '@openclaw-web-panel/admin-contract';

type ManualSectionDefinition = {
  id: string;
  title: string;
  description: string;
  fileName: string;
  keywords?: string[];
};

const DEFAULT_SECTION_CONTENT = '# 待补充\n\n该章节文档暂未创建。';

const SECTION_DEFINITIONS: ManualSectionDefinition[] = [
  {
    id: 'overview',
    title: '总览与导航',
    description: '介绍面板的整体结构、环境状态以及常用操作入口。',
    fileName: 'overview.md',
    keywords: ['首页', '导航', '当前环境', '环境状态'],
  },
  {
    id: 'environments',
    title: '环境管理',
    description: '说明本地/远程副本环境的切换、拉取、推送和网关重启。',
    fileName: 'environments.md',
    keywords: ['环境管理', 'ssh', 'pull', 'push', 'restart'],
  },
  {
    id: 'channels',
    title: '渠道设置',
    description: '介绍飞书、QQ、企业微信、个人微信以及路由与工作空间。',
    fileName: 'channels.md',
    keywords: ['飞书', 'qq', '企业微信', 'wecom', '微信', '路由与工作空间'],
  },
  {
    id: 'ai',
    title: 'AI 配置',
    description: '说明 Provider 快捷接入、模型维护以及常见字段含义。',
    fileName: 'ai.md',
    keywords: ['provider', 'model', 'apiKey', 'baseUrl', 'contextWindow'],
  },
  {
    id: 'config',
    title: '配置文件',
    description: '说明 openclaw.json 的分区查看、保存和备份恢复。',
    fileName: 'config.md',
    keywords: ['openclaw.json', '备份', '恢复', 'agents', 'plugins'],
  },
  {
    id: 'plugins-install',
    title: '插件管理与宿主机安装',
    description: '说明插件状态、宿主机安装方式及网关操作。',
    fileName: 'plugins-install.md',
    keywords: ['插件', '安装', '网关', 'enable', 'disable', 'uninstall'],
  },
  {
    id: 'field-reference',
    title: '字段速查',
    description: '集中列出高频字段，方便直接搜索 requireMention、groupPolicy 等关键词。',
    fileName: 'field-reference.md',
    keywords: ['requireMention', 'groupPolicy', 'allowFrom', 'routeTag', 'workspace'],
  },
  {
    id: 'builtin-plugins',
    title: '内置插件说明',
    description: '按插件 ID 整理 openclaw-main 内置插件的用途、常见操作和使用注意事项。',
    fileName: 'builtin-plugins.md',
    keywords: ['built-in plugins', 'bundled', 'extensions', 'providers', 'channels'],
  },
];

export class ManualManager {
  constructor(
    private readonly sourceDir: string,
    private readonly sections = SECTION_DEFINITIONS,
  ) {}

  getDocument(): ManualDocument {
    const resolvedDir = path.resolve(this.sourceDir);
    const sectionDocuments = this.sections.map((section) => this.readSection(resolvedDir, section));
    const updatedAt = sectionDocuments
      .map((section) => section.updatedAt)
      .filter((value): value is string => Boolean(value))
      .sort()
      .slice(-1)[0];

    return {
      title: '使用手册',
      description: '按功能分区介绍 OpenClaw Web Panel 的菜单、选项卡和高频字段，并支持搜索关键词。',
      sections: sectionDocuments,
      updatedAt,
    };
  }

  private readSection(sourceDir: string, section: ManualSectionDefinition): ManualSectionDocument {
    const sourcePath = path.resolve(sourceDir, section.fileName);
    const exists = fs.existsSync(sourcePath);
    const markdown = exists ? fs.readFileSync(sourcePath, 'utf-8') : DEFAULT_SECTION_CONTENT;
    const updatedAt = exists ? fs.statSync(sourcePath).mtime.toISOString() : undefined;

    return {
      id: section.id,
      title: section.title,
      description: section.description,
      sourcePath,
      markdown,
      updatedAt,
      keywords: section.keywords || [],
    };
  }
}

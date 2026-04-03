import type { ManualDocument, ManualSectionDocument } from '@openclaw-web-panel/admin-contract';

export const BUILTIN_PLUGIN_MANUAL_SECTION_ID = 'builtin-plugins';

export interface BuiltinPluginDocEntry {
  pluginId: string;
  markdown: string;
  summary: string;
}

function getBuiltinPluginSection(document?: ManualDocument | null): ManualSectionDocument | undefined {
  return document?.sections.find((section) => section.id === BUILTIN_PLUGIN_MANUAL_SECTION_ID);
}

function normalizePluginId(rawHeading: string): string | null {
  const trimmed = rawHeading.trim();
  if (!trimmed) {
    return null;
  }

  const match = trimmed.match(/^`?([a-z0-9][a-z0-9-]*)`?(?:\s|$)/i);
  return match?.[1]?.toLowerCase() || null;
}

function extractSummary(lines: string[]): string {
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) {
      continue;
    }

    if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      return trimmed.slice(2).trim();
    }

    return trimmed;
  }

  return '';
}

export function parseBuiltinPluginDocs(document?: ManualDocument | null): Map<string, BuiltinPluginDocEntry> {
  const section = getBuiltinPluginSection(document);
  if (!section?.markdown) {
    return new Map();
  }

  const lines = section.markdown.replace(/\r\n/g, '\n').split('\n');
  const docs = new Map<string, BuiltinPluginDocEntry>();
  let currentPluginId: string | null = null;
  let currentLines: string[] = [];

  const flush = () => {
    if (!currentPluginId) {
      return;
    }

    const markdown = currentLines.join('\n').trim();
    if (!markdown) {
      return;
    }

    docs.set(currentPluginId, {
      pluginId: currentPluginId,
      markdown,
      summary: extractSummary(currentLines),
    });
  };

  for (const line of lines) {
    const headingMatch = line.match(/^##\s+(.+)$/);
    if (headingMatch) {
      flush();
      currentPluginId = normalizePluginId(headingMatch[1]);
      currentLines = [line];
      continue;
    }

    if (currentPluginId) {
      currentLines.push(line);
    }
  }

  flush();
  return docs;
}

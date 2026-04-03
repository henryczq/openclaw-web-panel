export interface WorkspaceDocSection {
  key: string;
  title: string;
  body: string;
}

export function parseWorkspaceDocSections(content: string): WorkspaceDocSection[] {
  const normalized = String(content || '').replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const indices: number[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    if (/^##\s+/.test(lines[index] || '')) {
      indices.push(index);
    }
  }

  return indices.map((startIndex, position) => {
    const endIndex = position + 1 < indices.length ? indices[position + 1] : lines.length;
    const heading = lines[startIndex] || '';
    const title = heading.replace(/^##\s+/, '').trim() || `章节 ${position + 1}`;
    const body = lines.slice(startIndex + 1, endIndex).join('\n').replace(/^\n+/, '').replace(/\n+$/, '');

    return {
      key: `section-${position}`,
      title,
      body,
    };
  });
}

export function replaceWorkspaceDocSection(
  content: string,
  sectionIndex: number,
  nextBody: string,
): string {
  const normalized = String(content || '').replace(/\r\n/g, '\n');
  const lines = normalized.split('\n');
  const indices: number[] = [];

  for (let index = 0; index < lines.length; index += 1) {
    if (/^##\s+/.test(lines[index] || '')) {
      indices.push(index);
    }
  }

  if (sectionIndex < 0 || sectionIndex >= indices.length) {
    return normalized;
  }

  const startIndex = indices[sectionIndex];
  const endIndex = sectionIndex + 1 < indices.length ? indices[sectionIndex + 1] : lines.length;
  const heading = lines[startIndex] || '';
  const nextLines = String(nextBody || '').replace(/\r\n/g, '\n').split('\n');

  const rebuilt = [
    ...lines.slice(0, startIndex),
    heading,
    ...nextLines,
    ...lines.slice(endIndex),
  ];

  return rebuilt.join('\n').replace(/\n{3,}/g, '\n\n');
}

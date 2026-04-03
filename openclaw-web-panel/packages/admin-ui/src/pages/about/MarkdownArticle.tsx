import { Fragment, useMemo } from 'react';
import type { ReactNode } from 'react';
import { Typography } from 'antd';

type MarkdownBlock =
  | { type: 'heading'; level: number; text: string }
  | { type: 'paragraph'; lines: string[] }
  | { type: 'list'; items: string[] };

function parseMarkdown(markdown: string): MarkdownBlock[] {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: MarkdownBlock[] = [];
  let paragraph: string[] = [];
  let listItems: string[] = [];

  const flushParagraph = () => {
    if (paragraph.length > 0) {
      blocks.push({ type: 'paragraph', lines: paragraph });
      paragraph = [];
    }
  };

  const flushList = () => {
    if (listItems.length > 0) {
      blocks.push({ type: 'list', items: listItems });
      listItems = [];
    }
  };

  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed) {
      flushParagraph();
      flushList();
      continue;
    }

    const headingMatch = trimmed.match(/^(#{1,3})\s+(.*)$/);
    if (headingMatch) {
      flushParagraph();
      flushList();
      blocks.push({
        type: 'heading',
        level: headingMatch[1].length,
        text: headingMatch[2],
      });
      continue;
    }

    const listMatch = trimmed.match(/^[-*]\s+(.*)$/);
    if (listMatch) {
      flushParagraph();
      listItems.push(listMatch[1]);
      continue;
    }

    flushList();
    paragraph.push(trimmed);
  }

  flushParagraph();
  flushList();

  return blocks;
}

function renderInlineMarkdown(text: string, keyPrefix: string): ReactNode[] {
  const parts = text.split(/(\*\*.*?\*\*|`.*?`|\[[^\]]+\]\([^)]+\))/g).filter(Boolean);

  return parts.map((part, index) => {
    const strongMatch = part.match(/^\*\*(.*)\*\*$/);
    if (strongMatch) {
      return <strong key={`${keyPrefix}-strong-${index}`}>{strongMatch[1]}</strong>;
    }

    const codeMatch = part.match(/^`(.*)`$/);
    if (codeMatch) {
      return (
        <Typography.Text code key={`${keyPrefix}-code-${index}`}>
          {codeMatch[1]}
        </Typography.Text>
      );
    }

    const linkMatch = part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      return (
        <Typography.Link key={`${keyPrefix}-link-${index}`} href={linkMatch[2]} target="_blank">
          {linkMatch[1]}
        </Typography.Link>
      );
    }

    return <Fragment key={`${keyPrefix}-text-${index}`}>{part}</Fragment>;
  });
}

export function MarkdownArticle({ markdown }: { markdown: string }) {
  const blocks = useMemo(() => parseMarkdown(markdown), [markdown]);

  return (
    <div>
      {blocks.map((block, index) => {
        if (block.type === 'heading') {
          return (
            <Typography.Title
              key={`heading-${index}`}
              level={block.level === 1 ? 2 : block.level === 2 ? 3 : 4}
              style={{ marginTop: index === 0 ? 0 : 24 }}
            >
              {block.text}
            </Typography.Title>
          );
        }

        if (block.type === 'list') {
          return (
            <ul key={`list-${index}`} style={{ paddingLeft: 20, marginBottom: 16 }}>
              {block.items.map((item, itemIndex) => (
                <li key={`list-${index}-${itemIndex}`} style={{ marginBottom: 8 }}>
                  <Typography.Text>{renderInlineMarkdown(item, `list-${index}-${itemIndex}`)}</Typography.Text>
                </li>
              ))}
            </ul>
          );
        }

        return (
          <Typography.Paragraph key={`paragraph-${index}`}>
            {renderInlineMarkdown(block.lines.join(' '), `paragraph-${index}`)}
          </Typography.Paragraph>
        );
      })}
    </div>
  );
}

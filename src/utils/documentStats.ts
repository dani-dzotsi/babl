import type { JSONContent } from '@tiptap/core';

const BLOCK_NODE_TYPES = new Set([
  'paragraph',
  'heading',
  'blockquote',
  'codeBlock',
  'listItem',
  'taskItem',
  'tableRow',
]);

function collectNodeText(node: JSONContent, chunks: string[]): void {
  if (typeof node.text === 'string') {
    chunks.push(node.text);
  }

  if (node.content && node.content.length > 0) {
    const before = chunks.length;
    for (const child of node.content) {
      collectNodeText(child, chunks);
    }
    if (node.type && BLOCK_NODE_TYPES.has(node.type) && chunks.length > before) {
      chunks.push('\n');
    }
  } else if (node.type === 'hardBreak') {
    chunks.push('\n');
  }
}

export function extractPlainText(content: JSONContent): string {
  const chunks: string[] = [];
  collectNodeText(content, chunks);
  return chunks
    .join('')
    .replace(/\n{2,}/g, '\n')
    .trim();
}

export function computeWordCount(text: string): number {
  const trimmed = text.trim();
  if (!trimmed) return 0;
  return trimmed.split(/\s+/).filter(Boolean).length;
}

export function computeCharCount(text: string): number {
  return text.trim().length;
}

export function computeReadingTimeMinutes(wordCount: number): number {
  if (wordCount <= 0) return 0;
  return Math.max(1, Math.ceil(wordCount / 200));
}

export function computeExcerpt(text: string, maxLength = 140): string {
  const singleLine = text.replace(/\s+/g, ' ').trim();
  if (singleLine.length <= maxLength) return singleLine;
  const sliced = singleLine.slice(0, maxLength).trimEnd();
  return `${sliced}…`;
}

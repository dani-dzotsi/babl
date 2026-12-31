import { describe, expect, it } from 'vitest';
import type { JSONContent } from '@tiptap/core';
import {
  computeCharCount,
  computeExcerpt,
  computeReadingTimeMinutes,
  computeWordCount,
  extractPlainText,
} from '../documentStats';

describe('documentStats', () => {
  it('extracts plain text recursively from nested ProseMirror JSON', () => {
    const doc: JSONContent = {
      type: 'doc',
      content: [
        { type: 'heading', attrs: { level: 1 }, content: [{ type: 'text', text: 'Title' }] },
        {
          type: 'bulletList',
          content: [
            {
              type: 'listItem',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'First item' }] }],
            },
            {
              type: 'listItem',
              content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Second item' }] }],
            },
          ],
        },
      ],
    };

    expect(extractPlainText(doc)).toBe('Title\nFirst item\nSecond item');
  });

  it('returns empty string for empty doc', () => {
    expect(extractPlainText({ type: 'doc', content: [] })).toBe('');
  });

  it('counts words accurately with whitespace and unicode', () => {
    expect(computeWordCount('')).toBe(0);
    expect(computeWordCount('   \n\t  ')).toBe(0);
    expect(computeWordCount('Hello,   world!\nCafé résumé.')).toBe(4);
  });

  it('counts characters excluding leading/trailing whitespace', () => {
    expect(computeCharCount('  hello world  ')).toBe(11);
    expect(computeCharCount('')).toBe(0);
  });

  it('computes reading time with minimum 1 minute for non-empty text', () => {
    expect(computeReadingTimeMinutes(0)).toBe(0);
    expect(computeReadingTimeMinutes(50)).toBe(1);
    expect(computeReadingTimeMinutes(450)).toBe(3);
  });

  it('truncates long excerpts cleanly with ellipsis', () => {
    const long = 'word '.repeat(50).trim();
    const excerpt = computeExcerpt(long, 40);
    expect(excerpt.length).toBeLessThanOrEqual(41);
    expect(excerpt.endsWith('…')).toBe(true);
  });
});

import { describe, expect, it } from 'vitest';
import {
  buildStandaloneHtml,
  htmlToMarkdown,
  parseImportedFile,
  sanitizeImportedHtml,
} from '../exportImport';
import { CURRENT_SCHEMA_VERSION } from '../../types/document';
import { ImportError } from '../errors';

describe('exportImport', () => {
  it('strips script tags, event handlers, and javascript URLs via DOMPurify', () => {
    const dirty =
      '<h1>Safe</h1><script>alert("xss")</script><img src="x" onerror="alert(1)"><a href="javascript:alert(2)">click</a>';
    const clean = sanitizeImportedHtml(dirty);

    expect(clean).toContain('<h1>Safe</h1>');
    expect(clean).not.toContain('<script');
    expect(clean).not.toContain('onerror');
    expect(clean).not.toContain('javascript:');
  });

  it('escapes title and sanitizes body in standalone HTML export', () => {
    const html = buildStandaloneHtml('Report <script>x</script>', '<p>Hello</p><script>bad()</script>');
    expect(html).toContain('&lt;script&gt;x&lt;/script&gt;');
    expect(html).not.toContain('<script>bad()</script>');
    expect(html).toContain('<p>Hello</p>');
  });

  it('converts HTML to clean Markdown', () => {
    const md = htmlToMarkdown('<h1>Heading</h1><p>Hello <strong>world</strong></p>');
    expect(md).toContain('# Heading');
    expect(md).toContain('**world**');
  });

  it('parses valid versioned JSON backup', () => {
    const raw = JSON.stringify({
      id: 'abc',
      schemaVersion: CURRENT_SCHEMA_VERSION,
      title: 'Backup Doc',
      content: { type: 'doc', content: [{ type: 'paragraph', content: [{ type: 'text', text: 'Hi' }] }] },
      excerpt: 'Hi',
      wordCount: 1,
      createdAt: 100,
      updatedAt: 200,
    });
    const parsed = parseImportedFile('backup.json', raw);
    expect(parsed.format).toBe('json');
    expect(parsed.title).toBe('Backup Doc');
    expect(parsed.content?.type).toBe('doc');
  });

  it('throws ImportError for malformed JSON backup', () => {
    expect(() => parseImportedFile('broken.json', '{not valid json')).toThrow(ImportError);
    expect(() => parseImportedFile('wrong.json', JSON.stringify({ title: 'No schema' }))).toThrow(
      ImportError,
    );
  });

  it('parses Markdown and sanitizes embedded dangerous HTML', () => {
    const md = '# Notes\n\nSafe text <script>alert(1)</script>';
    const parsed = parseImportedFile('meeting-notes.md', md);
    expect(parsed.format).toBe('md');
    expect(parsed.title).toBe('meeting-notes');
    expect(parsed.sanitizedHtml).toContain('<h1>Notes</h1>');
    expect(parsed.sanitizedHtml).not.toContain('<script');
  });

  it('parses plain text into escaped HTML paragraphs', () => {
    const parsed = parseImportedFile('todo.txt', 'Line <b>one</b>\n\nLine two');
    expect(parsed.format).toBe('txt');
    expect(parsed.sanitizedHtml).toContain('&lt;b&gt;one&lt;/b&gt;');
    expect(parsed.sanitizedHtml).toContain('<p>Line two</p>');
  });

  it('rejects unsupported file extensions', () => {
    expect(() => parseImportedFile('archive.zip', 'PK')).toThrow(ImportError);
  });
});

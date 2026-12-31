import { describe, expect, it } from 'vitest';
import { Editor } from '@tiptap/core';
import { createEditorExtensions, isSafeUrl } from '../extensions';

describe('editor extensions', () => {
  it('validates safe URL protocols and blocks javascript/vbscript schemes', () => {
    expect(isSafeUrl('https://example.com')).toBe(true);
    expect(isSafeUrl('http://example.com/path')).toBe(true);
    expect(isSafeUrl('mailto:team@example.com')).toBe(true);
    expect(isSafeUrl('javascript:alert(1)')).toBe(false);
    expect(isSafeUrl('JAVASCRIPT:alert(1)')).toBe(false);
    expect(isSafeUrl('vbscript:msgbox(1)')).toBe(false);
    expect(isSafeUrl('data:text/html,<script>alert(1)</script>')).toBe(false);
  });

  it('supports FontSize mark command inside headless Tiptap editor', () => {
    const editor = new Editor({
      extensions: createEditorExtensions('Type here'),
      content: '<p>Hello world</p>',
    });

    editor.commands.selectAll();
    editor.commands.setFontSize('24px');
    expect(editor.getHTML()).toContain('font-size: 24px');

    editor.commands.unsetFontSize();
    expect(editor.getHTML()).not.toContain('font-size:');

    editor.destroy();
  });

  it('converts safe HTML into valid ProseMirror JSON content', () => {
    const editor = new Editor({
      extensions: createEditorExtensions(),
      content: '<h1>Doc</h1><p>Paragraph</p>',
    });

    const json = editor.getJSON();
    expect(json.type).toBe('doc');
    expect(json.content?.[0]?.type).toBe('heading');
    expect(json.content?.[1]?.type).toBe('paragraph');

    editor.destroy();
  });
});

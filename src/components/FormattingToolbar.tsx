import type { Editor } from '@tiptap/react';
import {
  AlignCenter,
  AlignJustify,
  AlignLeft,
  AlignRight,
  Bold,
  CheckSquare,
  Code,
  Columns3,
  Highlighter,
  Image as ImageIcon,
  Italic,
  Link as LinkIcon,
  List,
  ListOrdered,
  Minus,
  Palette,
  Quote,
  Redo2,
  RemoveFormatting,
  Rows3,
  Strikethrough,
  Table as TableIcon,
  Trash2,
  Underline,
  Undo2,
} from 'lucide-react';

interface FormattingToolbarProps {
  editor: Editor | null;
  onOpenLinkDialog: () => void;
  onOpenImageDialog: () => void;
}

const FONT_FAMILIES = [
  { label: 'Default (Sans)', value: '' },
  { label: 'Inter', value: 'Inter, sans-serif' },
  { label: 'Merriweather', value: 'Merriweather, Georgia, serif' },
  { label: 'Georgia', value: 'Georgia, serif' },
  { label: 'Arial', value: 'Arial, sans-serif' },
  { label: 'JetBrains Mono', value: '"JetBrains Mono", monospace' },
];

const FONT_SIZES = ['12px', '14px', '15px', '16px', '18px', '24px', '32px', '42px'];

export function FormattingToolbar({
  editor,
  onOpenLinkDialog,
  onOpenImageDialog,
}: FormattingToolbarProps) {
  if (!editor) return null;

  const headingValue = editor.isActive('heading', { level: 1 })
    ? 'h1'
    : editor.isActive('heading', { level: 2 })
      ? 'h2'
      : editor.isActive('heading', { level: 3 })
        ? 'h3'
        : 'p';

  const textStyleAttrs = editor.getAttributes('textStyle') as {
    fontFamily?: string;
    fontSize?: string;
    color?: string;
  };

  const handleHeadingChange = (value: string) => {
    const chain = editor.chain().focus();
    if (value === 'h1') chain.toggleHeading({ level: 1 }).run();
    else if (value === 'h2') chain.toggleHeading({ level: 2 }).run();
    else if (value === 'h3') chain.toggleHeading({ level: 3 }).run();
    else chain.setParagraph().run();
  };

  const inTable = editor.isActive('table');

  return (
    <div className="toolbar" role="toolbar" aria-label="Formatting toolbar">
      <div className="toolbar-group">
        <button
          type="button"
          className="toolbar-btn"
          aria-label="Undo"
          title="Undo (Ctrl/Cmd+Z)"
          disabled={!editor.can().undo()}
          onClick={() => editor.chain().focus().undo().run()}
        >
          <Undo2 size={16} />
        </button>
        <button
          type="button"
          className="toolbar-btn"
          aria-label="Redo"
          title="Redo (Ctrl/Cmd+Shift+Z)"
          disabled={!editor.can().redo()}
          onClick={() => editor.chain().focus().redo().run()}
        >
          <Redo2 size={16} />
        </button>
      </div>

      <div className="toolbar-group">
        <select
          className="toolbar-select"
          aria-label="Text style"
          value={headingValue}
          onChange={(event) => handleHeadingChange(event.target.value)}
        >
          <option value="p">Normal text</option>
          <option value="h1">Heading 1</option>
          <option value="h2">Heading 2</option>
          <option value="h3">Heading 3</option>
        </select>

        <select
          className="toolbar-select"
          aria-label="Font family"
          value={textStyleAttrs.fontFamily ?? ''}
          onChange={(event) => {
            const value = event.target.value;
            if (!value) editor.chain().focus().unsetFontFamily().run();
            else editor.chain().focus().setFontFamily(value).run();
          }}
        >
          {FONT_FAMILIES.map((font) => (
            <option key={font.label} value={font.value}>
              {font.label}
            </option>
          ))}
        </select>

        <select
          className="toolbar-select"
          aria-label="Font size"
          value={textStyleAttrs.fontSize ?? '15px'}
          onChange={(event) => {
            const value = event.target.value;
            if (!value) editor.chain().focus().unsetFontSize().run();
            else editor.chain().focus().setFontSize(value).run();
          }}
        >
          {FONT_SIZES.map((size) => (
            <option key={size} value={size}>
              {size.replace('px', '')}
            </option>
          ))}
        </select>
      </div>

      <div className="toolbar-group">
        <button
          type="button"
          className={`toolbar-btn ${editor.isActive('bold') ? 'is-active' : ''}`}
          aria-label="Bold"
          aria-pressed={editor.isActive('bold')}
          title="Bold (Ctrl/Cmd+B)"
          onClick={() => editor.chain().focus().toggleBold().run()}
        >
          <Bold size={16} />
        </button>
        <button
          type="button"
          className={`toolbar-btn ${editor.isActive('italic') ? 'is-active' : ''}`}
          aria-label="Italic"
          aria-pressed={editor.isActive('italic')}
          title="Italic (Ctrl/Cmd+I)"
          onClick={() => editor.chain().focus().toggleItalic().run()}
        >
          <Italic size={16} />
        </button>
        <button
          type="button"
          className={`toolbar-btn ${editor.isActive('underline') ? 'is-active' : ''}`}
          aria-label="Underline"
          aria-pressed={editor.isActive('underline')}
          title="Underline (Ctrl/Cmd+U)"
          onClick={() => editor.chain().focus().toggleUnderline().run()}
        >
          <Underline size={16} />
        </button>
        <button
          type="button"
          className={`toolbar-btn ${editor.isActive('strike') ? 'is-active' : ''}`}
          aria-label="Strikethrough"
          aria-pressed={editor.isActive('strike')}
          title="Strikethrough"
          onClick={() => editor.chain().focus().toggleStrike().run()}
        >
          <Strikethrough size={16} />
        </button>
        <button
          type="button"
          className={`toolbar-btn ${editor.isActive('code') ? 'is-active' : ''}`}
          aria-label="Inline code"
          aria-pressed={editor.isActive('code')}
          title="Inline code"
          onClick={() => editor.chain().focus().toggleCode().run()}
        >
          <Code size={16} />
        </button>
      </div>

      <div className="toolbar-group">
        <label className="color-input-label" title="Text color">
          <Palette size={16} aria-hidden="true" />
          <input
            type="color"
            aria-label="Text color"
            value={textStyleAttrs.color ?? '#1f2937'}
            onChange={(event) => editor.chain().focus().setColor(event.target.value).run()}
          />
        </label>
        <label className="color-input-label" title="Highlight color">
          <Highlighter size={16} aria-hidden="true" />
          <input
            type="color"
            aria-label="Highlight color"
            defaultValue="#fef08a"
            onChange={(event) =>
              editor.chain().focus().toggleHighlight({ color: event.target.value }).run()
            }
          />
        </label>
      </div>

      <div className="toolbar-group">
        <button
          type="button"
          className={`toolbar-btn ${editor.isActive({ textAlign: 'left' }) ? 'is-active' : ''}`}
          aria-label="Align left"
          title="Align left"
          onClick={() => editor.chain().focus().setTextAlign('left').run()}
        >
          <AlignLeft size={16} />
        </button>
        <button
          type="button"
          className={`toolbar-btn ${editor.isActive({ textAlign: 'center' }) ? 'is-active' : ''}`}
          aria-label="Align center"
          title="Align center"
          onClick={() => editor.chain().focus().setTextAlign('center').run()}
        >
          <AlignCenter size={16} />
        </button>
        <button
          type="button"
          className={`toolbar-btn ${editor.isActive({ textAlign: 'right' }) ? 'is-active' : ''}`}
          aria-label="Align right"
          title="Align right"
          onClick={() => editor.chain().focus().setTextAlign('right').run()}
        >
          <AlignRight size={16} />
        </button>
        <button
          type="button"
          className={`toolbar-btn ${editor.isActive({ textAlign: 'justify' }) ? 'is-active' : ''}`}
          aria-label="Justify"
          title="Justify"
          onClick={() => editor.chain().focus().setTextAlign('justify').run()}
        >
          <AlignJustify size={16} />
        </button>
      </div>

      <div className="toolbar-group">
        <button
          type="button"
          className={`toolbar-btn ${editor.isActive('bulletList') ? 'is-active' : ''}`}
          aria-label="Bullet list"
          aria-pressed={editor.isActive('bulletList')}
          title="Bullet list"
          onClick={() => editor.chain().focus().toggleBulletList().run()}
        >
          <List size={16} />
        </button>
        <button
          type="button"
          className={`toolbar-btn ${editor.isActive('orderedList') ? 'is-active' : ''}`}
          aria-label="Numbered list"
          aria-pressed={editor.isActive('orderedList')}
          title="Numbered list"
          onClick={() => editor.chain().focus().toggleOrderedList().run()}
        >
          <ListOrdered size={16} />
        </button>
        <button
          type="button"
          className={`toolbar-btn ${editor.isActive('taskList') ? 'is-active' : ''}`}
          aria-label="Task list"
          aria-pressed={editor.isActive('taskList')}
          title="Task list"
          onClick={() => editor.chain().focus().toggleTaskList().run()}
        >
          <CheckSquare size={16} />
        </button>
        <button
          type="button"
          className={`toolbar-btn ${editor.isActive('blockquote') ? 'is-active' : ''}`}
          aria-label="Blockquote"
          aria-pressed={editor.isActive('blockquote')}
          title="Blockquote"
          onClick={() => editor.chain().focus().toggleBlockquote().run()}
        >
          <Quote size={16} />
        </button>
        <button
          type="button"
          className="toolbar-btn"
          aria-label="Horizontal rule"
          title="Horizontal rule"
          onClick={() => editor.chain().focus().setHorizontalRule().run()}
        >
          <Minus size={16} />
        </button>
      </div>

      <div className="toolbar-group">
        <button
          type="button"
          className={`toolbar-btn ${editor.isActive('link') ? 'is-active' : ''}`}
          aria-label="Insert link"
          title="Insert link"
          onClick={onOpenLinkDialog}
        >
          <LinkIcon size={16} />
        </button>
        <button
          type="button"
          className="toolbar-btn"
          aria-label="Insert image"
          title="Insert image"
          onClick={onOpenImageDialog}
        >
          <ImageIcon size={16} />
        </button>
        <button
          type="button"
          className="toolbar-btn"
          aria-label="Insert table"
          title="Insert 3x3 table"
          onClick={() =>
            editor.chain().focus().insertTable({ rows: 3, cols: 3, withHeaderRow: true }).run()
          }
        >
          <TableIcon size={16} />
        </button>
        {inTable && (
          <>
            <button
              type="button"
              className="toolbar-btn"
              aria-label="Add row below"
              title="Add row below"
              onClick={() => editor.chain().focus().addRowAfter().run()}
            >
              <Rows3 size={16} />
            </button>
            <button
              type="button"
              className="toolbar-btn"
              aria-label="Add column right"
              title="Add column right"
              onClick={() => editor.chain().focus().addColumnAfter().run()}
            >
              <Columns3 size={16} />
            </button>
            <button
              type="button"
              className="toolbar-btn"
              aria-label="Delete table"
              title="Delete table"
              onClick={() => editor.chain().focus().deleteTable().run()}
            >
              <Trash2 size={16} />
            </button>
          </>
        )}
      </div>

      <div className="toolbar-group">
        <button
          type="button"
          className="toolbar-btn"
          aria-label="Clear formatting"
          title="Clear formatting"
          onClick={() => editor.chain().focus().clearNodes().unsetAllMarks().run()}
        >
          <RemoveFormatting size={16} />
        </button>
      </div>
    </div>
  );
}

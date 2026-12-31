import type { JSONContent } from '@tiptap/core';

export const WELCOME_DOC_TITLE = 'Welcome to Babel';

export const WELCOME_DOC_CONTENT: JSONContent = {
  type: 'doc',
  content: [
    {
      type: 'heading',
      attrs: { level: 1 },
      content: [{ type: 'text', text: 'Welcome to Babel' }],
    },
    {
      type: 'paragraph',
      content: [
        {
          type: 'text',
          text: 'Babel is a fast, local-first document editor built with production reliability in mind. Your documents are saved automatically inside your browser via IndexedDB, and can be exported anytime as HTML, Markdown, JSON backup, or Print / PDF.',
        },
      ],
    },
    {
      type: 'heading',
      attrs: { level: 2 },
      content: [{ type: 'text', text: 'What you can do right now' }],
    },
    {
      type: 'bulletList',
      content: [
        {
          type: 'listItem',
          content: [
            {
              type: 'paragraph',
              content: [
                { type: 'text', marks: [{ type: 'bold' }], text: 'Rich formatting:' },
                {
                  type: 'text',
                  text: ' headings, fonts, sizes, bold, italic, underline, strikethrough, colors, highlights, and text alignment.',
                },
              ],
            },
          ],
        },
        {
          type: 'listItem',
          content: [
            {
              type: 'paragraph',
              content: [
                { type: 'text', marks: [{ type: 'bold' }], text: 'Structured blocks:' },
                {
                  type: 'text',
                  text: ' bullet lists, numbered lists, interactive task checklists, blockquotes, code blocks, links, images, and resizable tables.',
                },
              ],
            },
          ],
        },
        {
          type: 'listItem',
          content: [
            {
              type: 'paragraph',
              content: [
                { type: 'text', marks: [{ type: 'bold' }], text: 'Safe import & export:' },
                {
                  type: 'text',
                  text: ' import Markdown, HTML, plain text, or versioned JSON backups—sanitized automatically before entering the editor.',
                },
              ],
            },
          ],
        },
      ],
    },
    {
      type: 'blockquote',
      content: [
        {
          type: 'paragraph',
          content: [
            {
              type: 'text',
              marks: [{ type: 'italic' }],
              text: 'Tip: Press Cmd/Ctrl+S to flush an immediate save, or Cmd/Ctrl+P for a clean print / PDF view without editor chrome.',
            },
          ],
        },
      ],
    },
  ],
};

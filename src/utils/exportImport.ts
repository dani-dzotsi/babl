import DOMPurify from 'dompurify';
import { marked } from 'marked';
import TurndownService from 'turndown';
import type { JSONContent } from '@tiptap/core';
import { parseDocumentRecord, type DocumentRecord } from '../types/document';
import { ImportError } from './errors';

export interface ParsedImport {
  title: string;
  format: 'json' | 'html' | 'md' | 'txt';
  content?: JSONContent;
  sanitizedHtml?: string;
}

const SAFE_DOMPURIFY_CONFIG = {
  USE_PROFILES: { html: true },
  FORBID_TAGS: ['script', 'style', 'iframe', 'object', 'embed', 'form'],
  FORBID_ATTR: ['onerror', 'onload', 'onclick', 'onmouseover', 'onfocus', 'onblur'],
};

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function stripExtension(fileName: string): string {
  return fileName.replace(/\.[^.]+$/, '').trim() || 'Imported Document';
}

function sanitizeFilename(title: string): string {
  const cleaned = title
    .toLowerCase()
    .replace(/[^a-z0-9-_]+/g, '-')
    .replace(/^-+|-+$/g, '');
  return cleaned || 'document';
}

export function sanitizeImportedHtml(rawHtml: string): string {
  return DOMPurify.sanitize(rawHtml, SAFE_DOMPURIFY_CONFIG);
}

export function buildStandaloneHtml(title: string, bodyHtml: string): string {
  const safeTitle = escapeHtml(title || 'Untitled Document');
  const safeBody = sanitizeImportedHtml(bodyHtml);

  return `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${safeTitle}</title>
  <style>
    body { font-family: Inter, -apple-system, BlinkMacSystemFont, "Segoe UI", sans-serif; line-height: 1.65; color: #1f2937; max-width: 720px; margin: 48px auto; padding: 0 24px; }
    h1, h2, h3 { line-height: 1.25; margin-top: 1.5em; }
    blockquote { border-left: 3px solid #9ca3af; padding-left: 16px; color: #4b5563; margin: 1em 0; }
    pre { background: #f3f4f6; padding: 12px 16px; border-radius: 6px; overflow-x: auto; }
    code { font-family: "JetBrains Mono", monospace; font-size: 0.9em; }
    table { border-collapse: collapse; width: 100%; margin: 1em 0; }
    th, td { border: 1px solid #d1d5db; padding: 8px 12px; text-align: left; }
    th { background: #f9fafb; font-weight: 600; }
    img { max-width: 100%; height: auto; }
  </style>
</head>
<body>
${safeBody}
</body>
</html>`;
}

export function htmlToMarkdown(html: string): string {
  const turndown = new TurndownService({
    headingStyle: 'atx',
    codeBlockStyle: 'fenced',
    emDelimiter: '*',
  });
  return turndown.turndown(sanitizeImportedHtml(html));
}

function triggerDownload(content: string, filename: string, mimeType: string): void {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}

export function exportDocumentAsHtml(doc: DocumentRecord, htmlContent: string): void {
  const fullHtml = buildStandaloneHtml(doc.title, htmlContent);
  triggerDownload(fullHtml, `${sanitizeFilename(doc.title)}.html`, 'text/html;charset=utf-8');
}

export function exportDocumentAsMarkdown(doc: DocumentRecord, htmlContent: string): void {
  const md = htmlToMarkdown(htmlContent);
  triggerDownload(md, `${sanitizeFilename(doc.title)}.md`, 'text/markdown;charset=utf-8');
}

export function exportDocumentAsJson(doc: DocumentRecord): void {
  const serialized = JSON.stringify(doc, null, 2);
  triggerDownload(
    serialized,
    `${sanitizeFilename(doc.title)}.babel.json`,
    'application/json;charset=utf-8',
  );
}

export function parseImportedFile(fileName: string, rawText: string): ParsedImport {
  if (!rawText.trim()) {
    throw new ImportError('The selected file is empty.', 'EMPTY_FILE');
  }

  const lower = fileName.toLowerCase();
  const baseTitle = stripExtension(fileName.replace(/\.babel\.json$/i, '.json'));

  if (lower.endsWith('.json')) {
    let parsed: unknown;
    try {
      parsed = JSON.parse(rawText);
    } catch (error) {
      throw new ImportError('The JSON file could not be parsed.', 'INVALID_JSON', error);
    }
    const record = parseDocumentRecord(parsed);
    return {
      title: record.title || baseTitle,
      format: 'json',
      content: record.content,
    };
  }

  if (lower.endsWith('.md') || lower.endsWith('.markdown')) {
    const rendered = marked.parse(rawText, { async: false });
    return {
      title: baseTitle,
      format: 'md',
      sanitizedHtml: sanitizeImportedHtml(rendered),
    };
  }

  if (lower.endsWith('.html') || lower.endsWith('.htm')) {
    const bodyMatch = rawText.match(/<body[^>]*>([\s\S]*?)<\/body>/i);
    const bodyContent = bodyMatch?.[1] ?? rawText;
    return {
      title: baseTitle,
      format: 'html',
      sanitizedHtml: sanitizeImportedHtml(bodyContent),
    };
  }

  if (lower.endsWith('.txt')) {
    const paragraphs = rawText
      .split(/\n{2,}/)
      .map((block) => `<p>${escapeHtml(block).replace(/\n/g, '<br />')}</p>`)
      .join('');
    return {
      title: baseTitle,
      format: 'txt',
      sanitizedHtml: paragraphs,
    };
  }

  throw new ImportError(
    'Unsupported file format. Please import a .json, .md, .html, or .txt file.',
    'UNSUPPORTED_FORMAT',
  );
}

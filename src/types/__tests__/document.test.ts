import { describe, expect, it } from 'vitest';
import { CURRENT_SCHEMA_VERSION, parseDocumentRecord } from '../document';
import { ImportError } from '../../utils/errors';

describe('parseDocumentRecord', () => {
  const validRecord = {
    id: 'doc-123',
    schemaVersion: CURRENT_SCHEMA_VERSION,
    title: 'Quarterly Plan',
    content: {
      type: 'doc',
      content: [
        {
          type: 'paragraph',
          content: [{ type: 'text', text: 'Hello world' }],
        },
      ],
    },
    excerpt: 'Hello world',
    wordCount: 2,
    createdAt: 1700000000000,
    updatedAt: 1700000005000,
  };

  it('accepts a valid v1 document record', () => {
    const parsed = parseDocumentRecord(validRecord);
    expect(parsed.id).toBe('doc-123');
    expect(parsed.schemaVersion).toBe(1);
    expect(parsed.title).toBe('Quarterly Plan');
    expect(parsed.wordCount).toBe(2);
  });

  it('rejects missing required fields with ImportError', () => {
    expect(() => parseDocumentRecord({ title: 'No ID or content' })).toThrow(ImportError);
  });

  it('rejects unsupported schemaVersion with ImportError', () => {
    expect(() => parseDocumentRecord({ ...validRecord, schemaVersion: 99 })).toThrow(ImportError);
  });

  it('rejects invalid content root node type', () => {
    expect(() =>
      parseDocumentRecord({ ...validRecord, content: { type: 'paragraph', content: [] } }),
    ).toThrow(ImportError);
  });
});

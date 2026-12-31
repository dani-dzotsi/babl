import { z } from 'zod';
import type { JSONContent } from '@tiptap/core';
import { ImportError } from '../utils/errors';

export const CURRENT_SCHEMA_VERSION = 1 as const;

const jsonContentSchema: z.ZodType<JSONContent> = z.lazy(() =>
  z.object({
    type: z.string().min(1),
    attrs: z.record(z.unknown()).optional(),
    content: z.array(jsonContentSchema).optional(),
    marks: z
      .array(
        z.object({
          type: z.string().min(1),
          attrs: z.record(z.unknown()).optional(),
        }),
      )
      .optional(),
    text: z.string().optional(),
  }),
);

export const documentRecordSchema = z.object({
  id: z.string().min(1),
  schemaVersion: z.literal(CURRENT_SCHEMA_VERSION),
  title: z.string().max(240),
  content: jsonContentSchema.refine((node) => node.type === 'doc', {
    message: 'Document content root node must have type "doc"',
  }),
  excerpt: z.string(),
  wordCount: z.number().int().nonnegative(),
  createdAt: z.number().finite().nonnegative(),
  updatedAt: z.number().finite().nonnegative(),
});

export type DocumentRecord = z.infer<typeof documentRecordSchema>;

export interface DocumentSummary {
  id: string;
  schemaVersion: typeof CURRENT_SCHEMA_VERSION;
  title: string;
  excerpt: string;
  wordCount: number;
  createdAt: number;
  updatedAt: number;
}

export type SaveStatus = 'saved' | 'saving' | 'error';

export function parseDocumentRecord(raw: unknown): DocumentRecord {
  const result = documentRecordSchema.safeParse(raw);
  if (!result.success) {
    const issue = result.error.issues[0];
    const detail = issue ? `${issue.path.join('.') || 'root'}: ${issue.message}` : 'Invalid schema';
    throw new ImportError(
      `Invalid document record (${detail})`,
      'INVALID_SCHEMA',
      result.error,
    );
  }
  return result.data;
}

export function toDocumentSummary(record: DocumentRecord): DocumentSummary {
  return {
    id: record.id,
    schemaVersion: record.schemaVersion,
    title: record.title,
    excerpt: record.excerpt,
    wordCount: record.wordCount,
    createdAt: record.createdAt,
    updatedAt: record.updatedAt,
  };
}

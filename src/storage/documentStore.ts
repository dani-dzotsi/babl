import type { JSONContent } from '@tiptap/core';
import type { DocumentRecord, DocumentSummary } from '../types/document';

export interface DocumentStore {
  list: () => Promise<DocumentSummary[]>;
  get: (id: string) => Promise<DocumentRecord | null>;
  create: (title?: string, content?: JSONContent) => Promise<DocumentRecord>;
  save: (doc: DocumentRecord) => Promise<DocumentRecord>;
  duplicate: (id: string) => Promise<DocumentRecord>;
  delete: (id: string) => Promise<void>;
}

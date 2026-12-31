import { useMemo, useRef, useState } from 'react';
import {
  Copy,
  FilePlus2,
  Moon,
  Pencil,
  Search,
  Sun,
  Trash2,
  Upload,
} from 'lucide-react';
import type { DocumentSummary } from '../types/document';
import { Modal } from './Modal';

interface DocumentLibraryProps {
  documents: DocumentSummary[];
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onOpen: (id: string) => void;
  onCreate: () => Promise<void>;
  onRename: (id: string, title: string) => Promise<void>;
  onDuplicate: (id: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
  onImportFile: (file: File) => Promise<void>;
}

function formatRelativeDate(timestamp: number): string {
  const diffMs = Date.now() - timestamp;
  const diffMinutes = Math.floor(diffMs / 60_000);
  if (diffMinutes < 1) return 'Just now';
  if (diffMinutes < 60) return `${diffMinutes}m ago`;
  const diffHours = Math.floor(diffMinutes / 60);
  if (diffHours < 24) return `${diffHours}h ago`;
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export function DocumentLibrary({
  documents,
  theme,
  onToggleTheme,
  onOpen,
  onCreate,
  onRename,
  onDuplicate,
  onDelete,
  onImportFile,
}: DocumentLibraryProps) {
  const [query, setQuery] = useState('');
  const [renameTarget, setRenameTarget] = useState<DocumentSummary | null>(null);
  const [renameValue, setRenameValue] = useState('');
  const [deleteTarget, setDeleteTarget] = useState<DocumentSummary | null>(null);
  const [isBusy, setIsBusy] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const filteredDocs = useMemo(() => {
    const normalized = query.trim().toLowerCase();
    if (!normalized) return documents;
    return documents.filter(
      (doc) =>
        doc.title.toLowerCase().includes(normalized) ||
        doc.excerpt.toLowerCase().includes(normalized),
    );
  }, [documents, query]);

  const handleRenameSubmit = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!renameTarget) return;
    setIsBusy(true);
    try {
      await onRename(renameTarget.id, renameValue.trim() || 'Untitled Document');
      setRenameTarget(null);
    } finally {
      setIsBusy(false);
    }
  };

  const handleDeleteConfirm = async () => {
    if (!deleteTarget) return;
    setIsBusy(true);
    try {
      await onDelete(deleteTarget.id);
      setDeleteTarget(null);
    } finally {
      setIsBusy(false);
    }
  };

  const handleFileChange = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = '';
    if (!file) return;
    await onImportFile(file);
  };

  return (
    <div className="library-page">
      <header className="library-header">
        <div className="brand">
          <span className="brand-mark" aria-hidden="true">
            B
          </span>
          <span>Babel</span>
        </div>

        <div className="library-actions">
          <div className="search-input-wrap">
            <Search size={16} aria-hidden="true" />
            <input
              type="search"
              className="search-input"
              aria-label="Search documents"
              placeholder="Search documents…"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
            />
          </div>

          <input
            ref={fileInputRef}
            type="file"
            accept=".md,.markdown,.html,.htm,.txt,.json"
            className="sr-only"
            aria-label="Import document file"
            onChange={(event) => {
              void handleFileChange(event);
            }}
          />

          <button
            type="button"
            className="btn"
            onClick={() => fileInputRef.current?.click()}
          >
            <Upload size={16} aria-hidden="true" />
            <span>Import</span>
          </button>

          <button
            type="button"
            className="btn btn-primary"
            onClick={() => {
              void onCreate();
            }}
          >
            <FilePlus2 size={16} aria-hidden="true" />
            <span>New Document</span>
          </button>

          <button
            type="button"
            className="btn btn-icon"
            aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'}
            onClick={onToggleTheme}
          >
            {theme === 'dark' ? <Sun size={16} /> : <Moon size={16} />}
          </button>
        </div>
      </header>

      <main className="library-main">
        <h1 className="library-section-title">
          {query.trim() ? `Results (${filteredDocs.length})` : `Documents (${documents.length})`}
        </h1>

        {filteredDocs.length === 0 ? (
          <section className="empty-state">
            <h2>{query.trim() ? 'No matching documents' : 'No documents yet'}</h2>
            <p>
              {query.trim()
                ? 'Try a different search term or create a new document.'
                : 'Create a blank document or import a Markdown, HTML, TXT, or JSON file to get started.'}
            </p>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => {
                void onCreate();
              }}
            >
              <FilePlus2 size={16} aria-hidden="true" />
              <span>Create Document</span>
            </button>
          </section>
        ) : (
          <div className="doc-grid">
            {filteredDocs.map((doc) => (
              <article key={doc.id} className="doc-card">
                <button
                  type="button"
                  className="doc-card-open"
                  onClick={() => onOpen(doc.id)}
                >
                  <h2 className="doc-card-title">{doc.title}</h2>
                  <p className="doc-card-excerpt">{doc.excerpt || 'Empty document'}</p>
                  <div className="doc-card-meta">
                    <span>{doc.wordCount} words</span>
                    <span aria-hidden="true">·</span>
                    <span>{formatRelativeDate(doc.updatedAt)}</span>
                  </div>
                </button>
                <div className="doc-card-footer">
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon"
                    aria-label={`Rename ${doc.title}`}
                    title="Rename"
                    onClick={() => {
                      setRenameTarget(doc);
                      setRenameValue(doc.title);
                    }}
                  >
                    <Pencil size={15} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon"
                    aria-label={`Duplicate ${doc.title}`}
                    title="Duplicate"
                    onClick={() => {
                      void onDuplicate(doc.id);
                    }}
                  >
                    <Copy size={15} />
                  </button>
                  <button
                    type="button"
                    className="btn btn-ghost btn-icon"
                    aria-label={`Delete ${doc.title}`}
                    title="Delete"
                    onClick={() => setDeleteTarget(doc)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>

      <Modal
        open={renameTarget !== null}
        title="Rename document"
        onClose={() => setRenameTarget(null)}
      >
        <form onSubmit={(event) => void handleRenameSubmit(event)}>
          <div className="form-field">
            <label htmlFor="rename-doc-input">Title</label>
            <input
              id="rename-doc-input"
              className="form-input"
              value={renameValue}
              maxLength={240}
              onChange={(event) => setRenameValue(event.target.value)}
            />
          </div>
          <div className="modal-footer">
            <button type="button" className="btn" onClick={() => setRenameTarget(null)}>
              Cancel
            </button>
            <button type="submit" className="btn btn-primary" disabled={isBusy}>
              Save
            </button>
          </div>
        </form>
      </Modal>

      <Modal
        open={deleteTarget !== null}
        title="Delete document"
        onClose={() => setDeleteTarget(null)}
      >
        <p style={{ margin: 0, color: 'var(--text-secondary)', lineHeight: 1.5 }}>
          Are you sure you want to permanently delete{' '}
          <strong>{deleteTarget?.title ?? 'this document'}</strong>? This cannot be undone.
        </p>
        <div className="modal-footer">
          <button type="button" className="btn" onClick={() => setDeleteTarget(null)}>
            Cancel
          </button>
          <button
            type="button"
            className="btn btn-danger"
            disabled={isBusy}
            onClick={() => void handleDeleteConfirm()}
          >
            Delete
          </button>
        </div>
      </Modal>
    </div>
  );
}

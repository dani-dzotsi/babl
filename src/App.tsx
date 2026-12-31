import { lazy, Suspense, useCallback, useEffect, useMemo, useState } from 'react';
import { Editor } from '@tiptap/core';
import { createIndexedDbStore } from './storage/indexedDbStore';
import { createCrossTabSync } from './storage/crossTabSync';
import { createEditorExtensions } from './editor/extensions';
import { WELCOME_DOC_CONTENT, WELCOME_DOC_TITLE } from './editor/defaultContent';
import {
  toDocumentSummary,
  type DocumentRecord,
  type DocumentSummary,
} from './types/document';
import { parseImportedFile } from './utils/exportImport';
import { logger } from './utils/logger';
import { ErrorBoundary } from './components/ErrorBoundary';
import { ToastProvider } from './components/ToastProvider';
import { useToast } from './components/toastContext';
import { DocumentLibrary } from './components/DocumentLibrary';

const EditorWorkspace = lazy(() => import('./components/EditorWorkspace'));

const THEME_STORAGE_KEY = 'babel-theme';

function readDocIdFromHash(): string | null {
  const match = window.location.hash.match(/^#\/doc\/([^/]+)$/);
  return match?.[1] ?? null;
}

function readInitialTheme(): 'light' | 'dark' {
  const stored = window.localStorage.getItem(THEME_STORAGE_KEY);
  return stored === 'dark' ? 'dark' : 'light';
}

function BabelShell() {
  const { pushToast } = useToast();
  const store = useMemo(() => createIndexedDbStore(), []);
  const crossTabSync = useMemo(() => createCrossTabSync(), []);

  const [theme, setTheme] = useState<'light' | 'dark'>(readInitialTheme);
  const [documents, setDocuments] = useState<DocumentSummary[]>([]);
  const [activeDoc, setActiveDoc] = useState<DocumentRecord | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    window.localStorage.setItem(THEME_STORAGE_KEY, theme);
  }, [theme]);

  useEffect(() => {
    return () => crossTabSync.close();
  }, [crossTabSync]);

  const refreshList = useCallback(async () => {
    const list = await store.list();
    setDocuments(list);
    return list;
  }, [store]);

  const openDocument = useCallback(
    async (id: string) => {
      try {
        const record = await store.get(id);
        if (!record) {
          pushToast('Document could not be found.', 'error');
          window.location.hash = '';
          setActiveDoc(null);
          return;
        }
        setActiveDoc(record);
        window.location.hash = `#/doc/${record.id}`;
      } catch (error) {
        logger.error('Failed to open document', { id, error });
        pushToast(
          error instanceof Error ? error.message : 'Unable to open document.',
          'error',
        );
      }
    },
    [store, pushToast],
  );

  // Initial load + welcome doc seeding
  useEffect(() => {
    let cancelled = false;

    const bootstrap = async () => {
      try {
        let list = await store.list();
        if (list.length === 0) {
          const welcome = await store.create(WELCOME_DOC_TITLE, WELCOME_DOC_CONTENT);
          list = [toDocumentSummary(welcome)];
        }
        if (cancelled) return;
        setDocuments(list);

        const hashDocId = readDocIdFromHash();
        if (hashDocId) {
          const record = await store.get(hashDocId);
          if (!cancelled && record) {
            setActiveDoc(record);
          }
        }
      } catch (error) {
        logger.error('Failed to initialize Babel storage', { error });
        if (!cancelled) {
          pushToast(
            error instanceof Error ? error.message : 'Failed to initialize browser storage.',
            'error',
          );
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    };

    void bootstrap();
    return () => {
      cancelled = true;
    };
  }, [store, pushToast]);

  // Sync browser Back/Forward hash navigation
  useEffect(() => {
    const onHashChange = () => {
      const id = readDocIdFromHash();
      if (!id) {
        setActiveDoc(null);
      } else {
        void openDocument(id);
      }
    };
    window.addEventListener('hashchange', onHashChange);
    return () => window.removeEventListener('hashchange', onHashChange);
  }, [openDocument]);

  const handleCreate = async () => {
    try {
      const created = await store.create('Untitled Document');
      await refreshList();
      setActiveDoc(created);
      window.location.hash = `#/doc/${created.id}`;
    } catch (error) {
      logger.error('Failed to create document', { error });
      pushToast(error instanceof Error ? error.message : 'Could not create document.', 'error');
    }
  };

  const handleRename = async (id: string, title: string) => {
    try {
      const existing = await store.get(id);
      if (!existing) return;
      await store.save({ ...existing, title, updatedAt: Date.now() });
      await refreshList();
      pushToast('Document renamed.', 'success');
    } catch (error) {
      logger.error('Failed to rename document', { id, error });
      pushToast(error instanceof Error ? error.message : 'Could not rename document.', 'error');
    }
  };

  const handleDuplicate = async (id: string) => {
    try {
      await store.duplicate(id);
      await refreshList();
      pushToast('Document duplicated.', 'success');
    } catch (error) {
      logger.error('Failed to duplicate document', { id, error });
      pushToast(error instanceof Error ? error.message : 'Could not duplicate document.', 'error');
    }
  };

  const handleDelete = async (id: string) => {
    try {
      await store.delete(id);
      crossTabSync.notifyDeleted(id);
      await refreshList();
      pushToast('Document deleted.', 'success');
    } catch (error) {
      logger.error('Failed to delete document', { id, error });
      pushToast(error instanceof Error ? error.message : 'Could not delete document.', 'error');
    }
  };

  const handleImportFile = async (file: File) => {
    try {
      const rawText = await file.text();
      const parsed = parseImportedFile(file.name, rawText);

      let content = parsed.content;
      if (!content && parsed.sanitizedHtml !== undefined) {
        const tempEditor = new Editor({
          extensions: createEditorExtensions(),
          content: parsed.sanitizedHtml,
        });
        content = tempEditor.getJSON();
        tempEditor.destroy();
      }

      const created = await store.create(parsed.title, content);
      await refreshList();
      setActiveDoc(created);
      window.location.hash = `#/doc/${created.id}`;
      pushToast(`Imported "${created.title}".`, 'success');
    } catch (error) {
      logger.error('Failed to import file', { fileName: file.name, error });
      pushToast(error instanceof Error ? error.message : 'Could not import file.', 'error');
    }
  };

  const handleDocSaved = useCallback((saved: DocumentRecord) => {
    setDocuments((prev) => {
      const summary = toDocumentSummary(saved);
      const exists = prev.some((item) => item.id === summary.id);
      const next = exists
        ? prev.map((item) => (item.id === summary.id ? summary : item))
        : [summary, ...prev];
      return next.sort((a, b) => b.updatedAt - a.updatedAt);
    });
  }, []);

  if (loading) {
    return <div className="loading-state">Loading Babel…</div>;
  }

  return (
    <div className="app-shell">
      {activeDoc ? (
        <ErrorBoundary
          fallbackTitle="The editor encountered an error"
          resetLabel="Back to document library"
          onReset={() => {
            window.location.hash = '';
            setActiveDoc(null);
          }}
        >
          <Suspense fallback={<div className="loading-state">Opening editor…</div>}>
            <EditorWorkspace
              key={activeDoc.id}
              initialDoc={activeDoc}
              store={store}
              crossTabSync={crossTabSync}
              theme={theme}
              onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
              onBack={() => {
                window.location.hash = '';
                setActiveDoc(null);
              }}
              onDocSaved={handleDocSaved}
            />
          </Suspense>
        </ErrorBoundary>
      ) : (
        <DocumentLibrary
          documents={documents}
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'dark' ? 'light' : 'dark'))}
          onOpen={(id) => void openDocument(id)}
          onCreate={handleCreate}
          onRename={handleRename}
          onDuplicate={handleDuplicate}
          onDelete={handleDelete}
          onImportFile={handleImportFile}
        />
      )}
    </div>
  );
}

export function App() {
  return (
    <ErrorBoundary fallbackTitle="Babel encountered an unexpected error">
      <ToastProvider>
        <BabelShell />
      </ToastProvider>
    </ErrorBoundary>
  );
}

export default App;

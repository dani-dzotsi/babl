import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { EditorContent, useEditor } from '@tiptap/react';
import { createEditorExtensions } from '../editor/extensions';
import type { DocumentRecord, SaveStatus } from '../types/document';
import type { DocumentStore } from '../storage/documentStore';
import type { CrossTabSync } from '../storage/crossTabSync';
import {
  computeCharCount,
  computeExcerpt,
  computeReadingTimeMinutes,
  computeWordCount,
  extractPlainText,
} from '../utils/documentStats';
import {
  exportDocumentAsHtml,
  exportDocumentAsJson,
  exportDocumentAsMarkdown,
} from '../utils/exportImport';
import { createSaveQueue } from '../utils/saveQueue';
import { logger } from '../utils/logger';
import { EditorHeader } from './EditorHeader';
import { FormattingToolbar } from './FormattingToolbar';
import { ImageDialog, LinkDialog } from './EditorDialogs';
import { StatusBar } from './StatusBar';
import { useToast } from './toastContext';

interface EditorWorkspaceProps {
  initialDoc: DocumentRecord;
  store: DocumentStore;
  crossTabSync: CrossTabSync;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  onBack: () => void;
  onDocSaved: (doc: DocumentRecord) => void;
}

const AUTOSAVE_DELAY_MS = 600;

export default function EditorWorkspace({
  initialDoc,
  store,
  crossTabSync,
  theme,
  onToggleTheme,
  onBack,
  onDocSaved,
}: EditorWorkspaceProps) {
  const { pushToast } = useToast();
  const [title, setTitle] = useState(initialDoc.title);
  const [saveStatus, setSaveStatus] = useState<SaveStatus>('saved');
  const [zoom, setZoom] = useState(100);
  const [linkDialogOpen, setLinkDialogOpen] = useState(false);
  const [imageDialogOpen, setImageDialogOpen] = useState(false);
  const [externalUpdateAt, setExternalUpdateAt] = useState<number | null>(null);

  const initialText = useMemo(() => extractPlainText(initialDoc.content), [initialDoc.content]);
  const [wordCount, setWordCount] = useState(() => computeWordCount(initialText));
  const [charCount, setCharCount] = useState(() => computeCharCount(initialText));

  const docRef = useRef<DocumentRecord>(initialDoc);
  const debounceTimerRef = useRef<number | null>(null);

  const saveQueue = useMemo(
    () =>
      createSaveQueue<DocumentRecord>(async (snapshot) => {
        const persisted = await store.save(snapshot);
        docRef.current = persisted;
        crossTabSync.notifyUpdated(persisted.id, persisted.updatedAt);
        onDocSaved(persisted);
      }),
    [store, crossTabSync, onDocSaved],
  );

  const flushSave = useCallback(async () => {
    if (debounceTimerRef.current !== null) {
      window.clearTimeout(debounceTimerRef.current);
      debounceTimerRef.current = null;
    }
    setSaveStatus('saving');
    try {
      await saveQueue.flush();
      setSaveStatus('saved');
    } catch (error) {
      logger.error('Failed to persist document', { docId: docRef.current.id, error });
      setSaveStatus('error');
      const message =
        error instanceof Error ? error.message : 'Unable to save document to browser storage.';
      pushToast(message, 'error');
    }
  }, [saveQueue, pushToast]);

  const scheduleSave = useCallback(
    (nextSnapshot: DocumentRecord) => {
      docRef.current = nextSnapshot;
      setSaveStatus('saving');

      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
      }

      debounceTimerRef.current = window.setTimeout(() => {
        debounceTimerRef.current = null;
        saveQueue.enqueue(docRef.current);
        void flushSave();
      }, AUTOSAVE_DELAY_MS);
    },
    [saveQueue, flushSave],
  );

  const extensions = useMemo(() => createEditorExtensions(), []);

  const editor = useEditor({
    extensions,
    content: initialDoc.content,
    editorProps: {
      attributes: {
        class: 'babel-editor',
        role: 'textbox',
        'aria-multiline': 'true',
        'aria-label': 'Document body',
      },
    },
    onUpdate({ editor: activeEditor }) {
      const json = activeEditor.getJSON();
      const plain = extractPlainText(json);
      const nextWords = computeWordCount(plain);
      setWordCount(nextWords);
      setCharCount(computeCharCount(plain));

      scheduleSave({
        ...docRef.current,
        content: json,
        excerpt: computeExcerpt(plain),
        wordCount: nextWords,
        updatedAt: Date.now(),
      });
    },
  });

  // Subscribe to cross-tab edits for the active document
  useEffect(() => {
    return crossTabSync.subscribe((event) => {
      if (event.docId === initialDoc.id && event.type === 'doc-updated') {
        setExternalUpdateAt(event.updatedAt);
      }
      if (event.docId === initialDoc.id && event.type === 'doc-deleted') {
        pushToast('This document was deleted in another tab.', 'error');
      }
    });
  }, [crossTabSync, initialDoc.id, pushToast]);

  // Warn before closing tab if a save is still pending
  useEffect(() => {
    const onBeforeUnload = (event: BeforeUnloadEvent) => {
      if (debounceTimerRef.current !== null || saveQueue.hasPending()) {
        event.preventDefault();
        event.returnValue = '';
      }
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [saveQueue]);

  // Keyboard shortcuts: Cmd/Ctrl+S immediate save flush
  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 's') {
        event.preventDefault();
        saveQueue.enqueue(docRef.current);
        void flushSave();
        pushToast('Document saved.', 'success');
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [saveQueue, flushSave, pushToast]);

  // Clear pending timer on unmount
  useEffect(() => {
    return () => {
      if (debounceTimerRef.current !== null) {
        window.clearTimeout(debounceTimerRef.current);
        saveQueue.enqueue(docRef.current);
        void saveQueue.flush().catch((error) => {
          logger.error('Failed to flush save on unmount', { error });
        });
      }
    };
  }, [saveQueue]);

  const handleTitleChange = (nextTitle: string) => {
    setTitle(nextTitle);
    scheduleSave({
      ...docRef.current,
      title: nextTitle,
      updatedAt: Date.now(),
    });
  };

  const handleBack = async () => {
    if (debounceTimerRef.current !== null) {
      saveQueue.enqueue(docRef.current);
      await flushSave();
    }
    onBack();
  };

  const handleReloadLatest = async () => {
    try {
      const latest = await store.get(initialDoc.id);
      if (latest && editor) {
        docRef.current = latest;
        setTitle(latest.title);
        editor.commands.setContent(latest.content);
        const plain = extractPlainText(latest.content);
        setWordCount(computeWordCount(plain));
        setCharCount(computeCharCount(plain));
        setExternalUpdateAt(null);
        setSaveStatus('saved');
        pushToast('Loaded latest version.', 'success');
      }
    } catch (error) {
      logger.error('Failed to reload latest document', { error });
      pushToast('Could not reload latest version.', 'error');
    }
  };

  const activeLinkUrl =
    (editor?.getAttributes('link') as { href?: string } | undefined)?.href ?? '';

  return (
    <div className="workspace">
      <EditorHeader
        title={title}
        saveStatus={saveStatus}
        theme={theme}
        onBack={() => void handleBack()}
        onTitleChange={handleTitleChange}
        onTitleBlur={() => {
          saveQueue.enqueue(docRef.current);
          void flushSave();
        }}
        onPrint={() => window.print()}
        onExportHtml={() => {
          if (editor) exportDocumentAsHtml(docRef.current, editor.getHTML());
        }}
        onExportMarkdown={() => {
          if (editor) exportDocumentAsMarkdown(docRef.current, editor.getHTML());
        }}
        onExportJson={() => exportDocumentAsJson(docRef.current)}
        onToggleTheme={onToggleTheme}
      />

      <FormattingToolbar
        editor={editor}
        onOpenLinkDialog={() => setLinkDialogOpen(true)}
        onOpenImageDialog={() => setImageDialogOpen(true)}
      />

      {externalUpdateAt !== null && (
        <div className="sync-banner" role="status">
          <span>This document was updated in another browser tab.</span>
          <div style={{ display: 'flex', gap: 8 }}>
            <button type="button" className="btn" onClick={() => setExternalUpdateAt(null)}>
              Dismiss
            </button>
            <button
              type="button"
              className="btn btn-primary"
              onClick={() => void handleReloadLatest()}
            >
              Load latest
            </button>
          </div>
        </div>
      )}

      <main className="canvas-scroll">
        <div
          className="page-sheet"
          style={{ transform: zoom === 100 ? undefined : `scale(${zoom / 100})` }}
        >
          <EditorContent editor={editor} />
        </div>
      </main>

      <StatusBar
        wordCount={wordCount}
        charCount={charCount}
        readingTimeMinutes={computeReadingTimeMinutes(wordCount)}
        zoom={zoom}
        onZoomChange={setZoom}
      />

      <LinkDialog
        open={linkDialogOpen}
        initialUrl={activeLinkUrl}
        onClose={() => setLinkDialogOpen(false)}
        onApply={(url) => editor?.chain().focus().extendMarkRange('link').setLink({ href: url }).run()}
        onRemove={() => editor?.chain().focus().unsetLink().run()}
      />

      <ImageDialog
        open={imageDialogOpen}
        onClose={() => setImageDialogOpen(false)}
        onInsert={(src, alt) => editor?.chain().focus().setImage({ src, alt }).run()}
      />
    </div>
  );
}

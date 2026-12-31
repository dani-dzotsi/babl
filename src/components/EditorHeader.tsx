import { useEffect, useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowLeft,
  Check,
  Download,
  FileCode,
  FileJson,
  FileText,
  Loader2,
  Moon,
  Printer,
  Sun,
} from 'lucide-react';
import type { SaveStatus } from '../types/document';

interface EditorHeaderProps {
  title: string;
  saveStatus: SaveStatus;
  theme: 'light' | 'dark';
  onBack: () => void;
  onTitleChange: (title: string) => void;
  onTitleBlur: () => void;
  onPrint: () => void;
  onExportHtml: () => void;
  onExportMarkdown: () => void;
  onExportJson: () => void;
  onToggleTheme: () => void;
}

export function EditorHeader({
  title,
  saveStatus,
  theme,
  onBack,
  onTitleChange,
  onTitleBlur,
  onPrint,
  onExportHtml,
  onExportMarkdown,
  onExportJson,
  onToggleTheme,
}: EditorHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const dropdownRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!menuOpen) return;
    const onMouseDown = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setMenuOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') setMenuOpen(false);
    };
    document.addEventListener('mousedown', onMouseDown);
    document.addEventListener('keydown', onKeyDown);
    return () => {
      document.removeEventListener('mousedown', onMouseDown);
      document.removeEventListener('keydown', onKeyDown);
    };
  }, [menuOpen]);

  return (
    <header className="editor-header">
      <div className="editor-header-left">
        <button
          type="button"
          className="btn btn-ghost btn-icon"
          aria-label="Back to document library"
          title="Back to documents"
          onClick={onBack}
        >
          <ArrowLeft size={18} />
        </button>

        <input
          type="text"
          className="doc-title-input"
          aria-label="Document title"
          value={title}
          maxLength={240}
          placeholder="Untitled Document"
          onChange={(event) => onTitleChange(event.target.value)}
          onBlur={onTitleBlur}
        />

        <span className={`save-badge ${saveStatus}`} aria-live="polite">
          {saveStatus === 'saving' && (
            <>
              <Loader2 size={14} aria-hidden="true" />
              <span>Saving…</span>
            </>
          )}
          {saveStatus === 'saved' && (
            <>
              <Check size={14} aria-hidden="true" />
              <span>Saved</span>
            </>
          )}
          {saveStatus === 'error' && (
            <>
              <AlertCircle size={14} aria-hidden="true" />
              <span>Save failed</span>
            </>
          )}
        </span>
      </div>

      <div className="editor-header-right">
        <button
          type="button"
          className="btn btn-icon"
          aria-label="Print document"
          title="Print / Save as PDF"
          onClick={onPrint}
        >
          <Printer size={16} />
        </button>

        <div className="dropdown" ref={dropdownRef}>
          <button
            type="button"
            className="btn"
            aria-haspopup="menu"
            aria-expanded={menuOpen}
            onClick={() => setMenuOpen((prev) => !prev)}
          >
            <Download size={16} aria-hidden="true" />
            <span>Export</span>
          </button>

          {menuOpen && (
            <div className="dropdown-menu" role="menu">
              <button
                type="button"
                className="dropdown-item"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onExportHtml();
                }}
              >
                <FileCode size={15} aria-hidden="true" />
                <span>HTML (.html)</span>
              </button>
              <button
                type="button"
                className="dropdown-item"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onExportMarkdown();
                }}
              >
                <FileText size={15} aria-hidden="true" />
                <span>Markdown (.md)</span>
              </button>
              <button
                type="button"
                className="dropdown-item"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onExportJson();
                }}
              >
                <FileJson size={15} aria-hidden="true" />
                <span>JSON backup (.json)</span>
              </button>
              <button
                type="button"
                className="dropdown-item"
                role="menuitem"
                onClick={() => {
                  setMenuOpen(false);
                  onPrint();
                }}
              >
                <Printer size={15} aria-hidden="true" />
                <span>Print / PDF</span>
              </button>
            </div>
          )}
        </div>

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
  );
}

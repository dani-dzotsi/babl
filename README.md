# babl

**babl** is a production-grade, local-first web document editor built with React, TypeScript, Vite, and Tiptap (ProseMirror). It provides core rich-text editing, document management, safe import/export, and print-to-PDF fidelity behind a clean, extensible architecture.

## Features

- **Document Library:** Create, search, open, rename, duplicate, and delete documents with accessible in-app confirmation modals.
- **Rich Text Editor:** Paper-style US Letter canvas with undo/redo, headings (H1–H3), font family, font size, bold, italic, underline, strikethrough, inline code, text color, highlight, alignment, bullet/numbered/task lists, blockquotes, horizontal rules, links, images (URL or local upload up to 5 MB), and resizable tables.
- **Local-First Persistence:** Automatic saving via IndexedDB behind an async `DocumentStore` interface, paired with a serialized save queue, `beforeunload` dirty-state guard, and `BroadcastChannel` cross-tab update notifications.
- **Import & Export:**
  - Export to standalone `.html`, Markdown (`.md`), versioned JSON backup (`.babel.json`), or Print / Save as PDF (`@media print`).
  - Import `.md`, `.html`, `.txt`, and `.json` files with `DOMPurify` XSS sanitization and `zod` schema validation (`schemaVersion: 1`).
- **UI & Accessibility:** Light/dark chrome toggle, zoom (`75%`–`150%`), live word/character count and reading time, React `ErrorBoundary` recovery, focus-managed dialogs (`Escape` to close), `role="toolbar"`, and visible `:focus-visible` outlines.

## Tech Stack

- **UI:** React 19, TypeScript (strict + `noUncheckedIndexedAccess`), Vanilla CSS with custom properties, `lucide-react`
- **Editor:** Tiptap / ProseMirror
- **Validation & Security:** `zod`, `DOMPurify`, `marked`, `turndown`
- **Tooling & Tests:** Vite 6, Vitest, React Testing Library, `fake-indexeddb`, ESLint 9 (`jsx-a11y`), Prettier

## Getting Started

**Prerequisites:** Node.js and `pnpm`

```bash
make install   # or: pnpm install
make dev       # or: pnpm dev
```

Open the local URL printed by Vite (default `http://localhost:5173/`).

## Commands

Run `make` (or `make help`) to list all targets:

| Command | Description |
| :--- | :--- |
| `make install` | Install dependencies |
| `make dev` | Start the Vite development server |
| `make build` | Build for production |
| `make preview` | Preview the production build locally |
| `make typecheck` | Run TypeScript type checking (`tsc --noEmit`) |
| `make lint` | Run ESLint checks |
| `make format` | Format code with Prettier |
| `make format-check` | Check formatting without modifying files |
| `make test` | Run the Vitest suite once |
| `make test-watch` | Run tests in watch mode |
| `make check` | Run the full gate (`typecheck`, `lint`, `test`, `build`) |
| `make clean` | Remove build artifacts and coverage |

## Project Structure

```text
├── GEMINI.md                  # Engineering standards & workflow rules
├── Makefile                   # Convenience targets for all scripts
└── src/
    ├── App.tsx                # Hash routing, library/workspace shell, lazy loading
    ├── types/document.ts      # Document types, zod schemas, schemaVersion
    ├── storage/               # DocumentStore interface, IndexedDB impl, cross-tab sync
    ├── editor/                # Tiptap extensions bundle & welcome content
    ├── utils/                 # Stats, save queue, errors, logger, import/export
    ├── components/            # Library, workspace, toolbar, dialogs, modals, toasts
    └── styles/                # Design tokens, global layout, editor, and print CSS
```

## Contributing & Standards

See [GEMINI.md](./GEMINI.md) for the repository's production engineering standards, planning-first workflow, and verification gate.

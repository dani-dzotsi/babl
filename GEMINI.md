# Babel — Project Engineering Rules (`GEMINI.md`)

This repository is **Babel**, a **production-level web-based document editor** (MS Word / Google Docs class)—**not a prototype**. Every change, review, and design decision must meet production engineering standards.

## 1. Planning-First Workflow

- **Always plan before coding.** For every feature, refactor, bug fix, or architectural change, produce a clear written plan covering scope, affected files, interfaces, failure modes, and verification steps—and get user approval before editing production code.
- **Keep decisions explicit.** Document trade-offs and assumptions in the plan rather than making silent shortcuts.

## 2. Superpowers Skills Enforcement

Whenever `superpowers` skills are available in the environment, you **MUST** use them before acting:

- **Starting any task:** `superpowers:using-superpowers`
- **Designing features or new behavior:** `superpowers:brainstorming`
- **Creating implementation plans:** `superpowers:writing-plans`
- **Writing or modifying code:** `superpowers:test-driven-development` (RED → GREEN → REFACTOR; no production code without a failing test first)
- **Debugging failures or unexpected behavior:** `superpowers:systematic-debugging`
- **Executing approved plans:** `superpowers:executing-plans` or `superpowers:subagent-driven-development`
- **Before claiming completion:** `superpowers:verification-before-completion`
- **Before merging major work:** `superpowers:requesting-code-review`

## 3. Production Engineering Standards

- **Strict TypeScript:** `strict: true` and `noUncheckedIndexedAccess: true` are mandatory. No untyped `any`, no blind `as` casts without validation, no unused symbols.
- **Error Handling & Resilience:**
  - No silent `catch {}` blocks. Use typed domain errors (`StorageError`, `ImportError`) and surface actionable UI feedback.
  - Log unexpected failures via `src/utils/logger.ts` (never scatter raw `console.log` calls in production paths).
  - Keep React `ErrorBoundary` around the app and editor canvas.
- **Security:**
  - Sanitize all imported HTML and rendered Markdown with `DOMPurify` before passing content into the editor or DOM.
  - Validate all stored and imported JSON documents with `zod` schemas and `schemaVersion`.
  - Block unsafe URL protocols (`javascript:`, untrusted schemes) in links and images.
- **No Prototype Shortcuts:**
  - Never use `window.alert`, `window.confirm`, or `window.prompt`. Use accessible in-app `Modal` and `Toast` components.
  - Protect unsaved edits with a serialized save queue and `beforeunload` dirty-state guard.
- **Accessibility (WCAG AA):**
  - Use semantic HTML, `role="toolbar"`, `aria-label`, `aria-pressed`, keyboard navigation, focus management in modals (`Escape` to close), and visible `:focus-visible` indicators.
  - Keep `eslint-plugin-jsx-a11y` clean with zero errors.
- **Architecture Boundaries:**
  - Persistence stays behind the async `DocumentStore` interface in `src/storage/` so backends/sync (REST, Postgres, Yjs/CRDT) can replace IndexedDB without rewriting UI or editor code.
  - Keep Tiptap/ProseMirror extensions isolated in `src/editor/extensions.ts` so future unique features plug in cleanly.
  - Prefer small, single-responsibility modules and pure utility functions.
- **Performance & Print Fidelity:**
  - Lazy-load heavy editor/converter paths where helpful and debounce expensive serialization/stat work.
  - Maintain clean `@media print` styling so Print / Save-as-PDF hides app chrome.

## 4. Verification Gate

Never claim a task or change is complete without running and passing:

```bash
pnpm typecheck && pnpm lint && pnpm test && pnpm build
```

All output must be checked directly in the current session.

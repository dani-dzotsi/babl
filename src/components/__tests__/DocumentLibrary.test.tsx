import { describe, expect, it, vi } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { DocumentLibrary } from '../DocumentLibrary';
import { ToastProvider } from '../ToastProvider';
import { CURRENT_SCHEMA_VERSION, type DocumentSummary } from '../../types/document';

const sampleDocs: DocumentSummary[] = [
  {
    id: '1',
    schemaVersion: CURRENT_SCHEMA_VERSION,
    title: 'Product Roadmap',
    excerpt: 'Planning milestones for Q1 and Q2.',
    wordCount: 42,
    createdAt: 1700000000000,
    updatedAt: 1700000100000,
  },
  {
    id: '2',
    schemaVersion: CURRENT_SCHEMA_VERSION,
    title: 'Meeting Notes',
    excerpt: 'Action items from design review.',
    wordCount: 18,
    createdAt: 1700000000000,
    updatedAt: 1700000050000,
  },
];

function renderLibrary(overrides?: Partial<Parameters<typeof DocumentLibrary>[0]>) {
  return render(
    <ToastProvider>
      <DocumentLibrary
        documents={sampleDocs}
        theme="light"
        onToggleTheme={vi.fn()}
        onOpen={vi.fn()}
        onCreate={vi.fn().mockResolvedValue(undefined)}
        onRename={vi.fn().mockResolvedValue(undefined)}
        onDuplicate={vi.fn().mockResolvedValue(undefined)}
        onDelete={vi.fn().mockResolvedValue(undefined)}
        onImportFile={vi.fn().mockResolvedValue(undefined)}
        {...overrides}
      />
    </ToastProvider>,
  );
}

describe('DocumentLibrary', () => {
  it('renders documents and filters by search query', async () => {
    renderLibrary();
    expect(screen.getByText('Product Roadmap')).toBeInTheDocument();
    expect(screen.getByText('Meeting Notes')).toBeInTheDocument();

    const search = screen.getByRole('searchbox', { name: /search documents/i });
    await userEvent.type(search, 'roadmap');

    expect(screen.getByText('Product Roadmap')).toBeInTheDocument();
    expect(screen.queryByText('Meeting Notes')).not.toBeInTheDocument();
  });

  it('requires confirmation modal before deleting a document', async () => {
    const onDelete = vi.fn().mockResolvedValue(undefined);
    renderLibrary({ onDelete });

    await userEvent.click(screen.getByRole('button', { name: 'Delete Product Roadmap' }));
    const dialog = screen.getByRole('dialog', { name: 'Delete document' });
    expect(onDelete).not.toHaveBeenCalled();

    await userEvent.click(within(dialog).getByRole('button', { name: 'Delete' }));
    expect(onDelete).toHaveBeenCalledWith('1');
  });

  it('calls onCreate when clicking New Document', async () => {
    const onCreate = vi.fn().mockResolvedValue(undefined);
    renderLibrary({ onCreate });

    await userEvent.click(screen.getByRole('button', { name: /new document/i }));
    expect(onCreate).toHaveBeenCalledTimes(1);
  });
});

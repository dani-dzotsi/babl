import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { EditorHeader } from '../EditorHeader';

describe('EditorHeader', () => {
  it('edits document title and shows save status', async () => {
    const onTitleChange = vi.fn();
    render(
      <EditorHeader
        title="Draft"
        saveStatus="saved"
        theme="light"
        onBack={vi.fn()}
        onTitleChange={onTitleChange}
        onTitleBlur={vi.fn()}
        onPrint={vi.fn()}
        onExportHtml={vi.fn()}
        onExportMarkdown={vi.fn()}
        onExportJson={vi.fn()}
        onToggleTheme={vi.fn()}
      />,
    );

    expect(screen.getByText('Saved')).toBeInTheDocument();

    const input = screen.getByRole('textbox', { name: /document title/i });
    await userEvent.type(input, '!');
    expect(onTitleChange).toHaveBeenCalledWith('Draft!');
  });

  it('opens export menu and triggers Markdown export', async () => {
    const onExportMarkdown = vi.fn();
    render(
      <EditorHeader
        title="Spec"
        saveStatus="saving"
        theme="light"
        onBack={vi.fn()}
        onTitleChange={vi.fn()}
        onTitleBlur={vi.fn()}
        onPrint={vi.fn()}
        onExportHtml={vi.fn()}
        onExportMarkdown={onExportMarkdown}
        onExportJson={vi.fn()}
        onToggleTheme={vi.fn()}
      />,
    );

    expect(screen.getByText('Saving…')).toBeInTheDocument();
    await userEvent.click(screen.getByRole('button', { name: /export/i }));
    await userEvent.click(screen.getByRole('menuitem', { name: /markdown/i }));
    expect(onExportMarkdown).toHaveBeenCalledTimes(1);
  });
});

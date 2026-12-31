import { describe, expect, it, vi } from 'vitest';
import { render, screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { ErrorBoundary } from '../ErrorBoundary';

function Boom(): never {
  throw new Error('Render explosion');
}

describe('ErrorBoundary', () => {
  it('renders accessible recovery UI when a child throws', async () => {
    const spy = vi.spyOn(console, 'error').mockImplementation(() => {});
    const onReset = vi.fn();

    render(
      <ErrorBoundary fallbackTitle="Editor crashed" onReset={onReset} resetLabel="Back to library">
        <Boom />
      </ErrorBoundary>,
    );

    expect(screen.getByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Editor crashed')).toBeInTheDocument();

    await userEvent.click(screen.getByRole('button', { name: 'Back to library' }));
    expect(onReset).toHaveBeenCalledTimes(1);

    spy.mockRestore();
  });
});

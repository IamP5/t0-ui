import '../../testing/jsdom';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { DialogDemo } from './dialog-demo';

describe('dialog demo', () => {
  it('keeps its form inside the dialog, so ui-sdk has nothing to warn about', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    try {
      await render(DialogDemo);
      await userEvent.setup().click(screen.getByRole('button', { name: 'Edit profile' }));

      const dialog = document.querySelector<HTMLElement>('[role=dialog]')!;
      const name = await waitFor(() => dialog.querySelector<HTMLInputElement>('input[name=name]')!);
      expect(name.form).not.toBeNull();
      expect(dialog.contains(name.form)).toBe(true);
      expect(warn.mock.calls.flat().join('\n')).not.toContain('renders inside a form');
    } finally {
      warn.mockRestore();
    }
  });
});

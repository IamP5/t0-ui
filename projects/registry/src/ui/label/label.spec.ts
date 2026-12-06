import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { Label } from './label';

describe('Label', () => {
  it('names a control by for, and a press on it reaches the control', async () => {
    const user = userEvent.setup();
    await render(`<label t0Label for="nick">Nickname</label><input id="nick" />`, { imports: [Label] });
    const label = screen.getByText('Nickname');
    expect(label).toHaveAttribute('data-slot', 'label');
    await user.click(label);
    expect(screen.getByRole('textbox', { name: 'Nickname' })).toHaveFocus();
  });

  it('names a wrapped checkbox and toggles it', async () => {
    const user = userEvent.setup();
    await render(`<label t0Label><button t0Checkbox></button> Remember me</label>`, {
      imports: [Label, Checkbox],
    });
    await user.click(screen.getByText('Remember me'));
    expect(screen.getByRole('checkbox', { name: 'Remember me' })).toHaveAttribute('aria-checked', 'true');
  });

  it('lets a user class win', async () => {
    await render(`<label t0Label class="text-lg gap-4">Big</label>`, { imports: [Label] });
    const label = screen.getByText('Big');
    expect(label).toHaveClass('text-lg', 'gap-4');
    expect(label).not.toHaveClass('text-sm');
  });
});

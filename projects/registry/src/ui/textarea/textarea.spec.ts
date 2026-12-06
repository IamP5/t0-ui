import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { Textarea } from './textarea';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

describe('Textarea', () => {
  it('renders a named multi-line field that takes typing', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    await render(
      `<div t0Field><label t0FieldLabel>Bio</label><textarea t0Textarea (valueChange)="change($event)"></textarea></div>`,
      { imports: [Textarea, Field, FieldLabel], componentProperties: { change } },
    );
    await user.click(screen.getByText('Bio'));
    const box = screen.getByRole('textbox', { name: 'Bio' });
    expect(box).toHaveFocus();
    expect(box).toHaveAttribute('data-slot', 'textarea');
    await user.keyboard('Hi');
    expect(change).toHaveBeenLastCalledWith('Hi');
  });

  it('is disabled and invalid with its field', async () => {
    await render(
      `<div t0Field disabled><label t0FieldLabel>Off</label><textarea t0Textarea></textarea></div>
       <div t0Field [invalid]="true"><label t0FieldLabel>Bad</label><textarea t0Textarea></textarea></div>`,
      { imports: [Textarea, Field, FieldLabel] },
    );
    expect(screen.getByRole('textbox', { name: 'Off' })).toBeDisabled();
    expect(screen.getByRole('textbox', { name: 'Bad' })).toHaveAttribute('aria-invalid', 'true');
  });

  it('lets a user class win', async () => {
    await render(`<label>Notes <textarea t0Textarea class="min-h-32"></textarea></label>`, {
      imports: [Textarea],
    });
    const box = screen.getByRole('textbox', { name: 'Notes' });
    expect(box).toHaveClass('min-h-32');
    expect(box).not.toHaveClass('min-h-16');
  });

  it('lets an agent find and fill it by name', async () => {
    await render(`<label>Feedback <textarea t0Textarea></textarea></label>`, { imports: [Textarea] });
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    const result = await agent.act({
      steps: [{ ref: 'Feedback', action: 'setValue', args: ['Great'] }],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(screen.getByRole('textbox', { name: 'Feedback' })).toHaveValue('Great');
  });
});

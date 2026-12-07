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

  it('emits submit on the shortcut and leaves a plain Enter to add a line', async () => {
    const user = userEvent.setup();
    const submit = vi.fn();
    await render(
      `<textarea t0Textarea aria-label="Reply" submitShortcut="mod+enter" (submit)="submit($event.value)"></textarea>`,
      { imports: [Textarea], componentProperties: { submit } },
    );
    const box = screen.getByRole('textbox', { name: 'Reply' });
    await user.click(box);
    await user.keyboard('Hi{Enter}');
    expect(submit).not.toHaveBeenCalled();
    expect(box).toHaveValue('Hi\n');
    await user.keyboard('{Control>}{Enter}{/Control}');
    expect(submit).toHaveBeenCalledExactlyOnceWith('Hi\n');
  });

  it('keeps its text when a change is cancelled', async () => {
    const user = userEvent.setup();
    const refuse = (change: { cancel(): void }) => change.cancel();
    await render(
      `<textarea t0Textarea aria-label="Locked" defaultValue="Kept" (beforeValueChange)="refuse($event)"></textarea>`,
      { imports: [Textarea], componentProperties: { refuse } },
    );
    const box = screen.getByRole('textbox', { name: 'Locked' });
    await user.type(box, '!');
    expect(box).toHaveValue('Kept');
  });

  it('lets an agent find, fill and clear it by name', async () => {
    const change = vi.fn();
    await render(`<label>Feedback <textarea t0Textarea (valueChange)="change($event)"></textarea></label>`, {
      imports: [Textarea],
      componentProperties: { change },
    });
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    const feedback = entries.find((entry) => entry.label === 'Feedback');
    expect(feedback, 'Feedback is missing from the snapshot').toMatchObject({
      component: 'textarea',
      actions: ['setValue', 'clear'],
    });
    const box = screen.getByRole('textbox', { name: 'Feedback' });

    const filled = await agent.act({ steps: [{ ref: 'Feedback', action: 'setValue', args: ['Great'] }] });
    expect(filled.ok, filled.error?.message).toBe(true);
    expect(box).toHaveValue('Great');
    expect(change).toHaveBeenLastCalledWith('Great');

    const cleared = await agent.act({ steps: [{ ref: 'Feedback', action: 'clear' }] });
    expect(cleared.ok, cleared.error?.message).toBe(true);
    expect(box).toHaveValue('');
    expect(change).toHaveBeenLastCalledWith('');
  });
});

import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { Radio, RadioGroup } from '@ui-sdk/angular/radio';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { Input } from '@/components/ui/input/input';
import { Label } from './label';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

describe('Label', () => {
  it('names a control by for, and a press on it reaches the control', async () => {
    const user = userEvent.setup();
    await render(`<label t0Label for="nick">Nickname</label><input t0Input id="nick" />`, { imports: [Label, Input] });
    const label = screen.getByText('Nickname');
    expect(label).toHaveAttribute('data-slot', 'label');
    await user.click(label);
    expect(screen.getByRole('textbox', { name: 'Nickname' })).toHaveFocus();
  });

  it('names a checkbox beside it and toggles it', async () => {
    const user = userEvent.setup();
    await render(`<button t0Checkbox id="terms"></button><label t0Label for="terms">Accept terms</label>`, {
      imports: [Label, Checkbox],
    });
    const control = screen.getByRole('checkbox', { name: 'Accept terms' });
    await user.click(screen.getByText('Accept terms'));
    expect(control).toHaveAttribute('aria-checked', 'true');
    await user.click(screen.getByText('Accept terms'));
    expect(control).toHaveAttribute('aria-checked', 'false');
  });

  it('names a wrapped checkbox and toggles it', async () => {
    const user = userEvent.setup();
    await render(`<label t0Label><button t0Checkbox></button> Remember me</label>`, {
      imports: [Label, Checkbox],
    });
    await user.click(screen.getByText('Remember me'));
    expect(screen.getByRole('checkbox', { name: 'Remember me' })).toHaveAttribute('aria-checked', 'true');
  });

  it('names a radio group, which a native label cannot, and a press focuses its radio', async () => {
    const user = userEvent.setup();
    await render(
      `<label t0Label for="speed">Shipping speed</label>
       <div uiRadioGroup id="speed" defaultValue="fast">
         <button uiRadio value="slow">Slow</button>
         <button uiRadio value="fast">Fast</button>
       </div>`,
      { imports: [Label, RadioGroup, Radio] },
    );
    expect(screen.getByRole('radiogroup', { name: 'Shipping speed' })).toBeTruthy();
    await user.click(screen.getByText('Shipping speed'));
    expect(screen.getByRole('radio', { name: 'Fast' })).toHaveFocus();
  });

  it('leaves a disabled control alone when pressed', async () => {
    const user = userEvent.setup();
    await render(`<button t0Checkbox id="locked" disabled></button><label t0Label for="locked">Locked</label>`, {
      imports: [Label, Checkbox],
    });
    await user.click(screen.getByText('Locked'));
    const control = screen.getByRole('checkbox', { name: 'Locked' });
    expect(control).toHaveAttribute('aria-checked', 'false');
    expect(control).not.toHaveFocus();
  });

  it('lets a user class win', async () => {
    await render(`<label t0Label class="text-lg gap-4">Big</label>`, { imports: [Label] });
    const label = screen.getByText('Big');
    expect(label).toHaveClass('text-lg', 'gap-4');
    expect(label).not.toHaveClass('text-sm');
  });

  it('lets an agent find a control by its label and change it', async () => {
    const change = vi.fn();
    await render(
      `<div>
         <button t0Checkbox id="terms" (checkedChange)="change($event)"></button>
         <label t0Label for="terms">Accept terms and conditions</label>
       </div>
       <label t0Label><button t0Checkbox></button> Send me the newsletter</label>
       <label t0Label for="nick">Nickname</label>
       <input t0Input id="nick" />`,
      { imports: [Label, Checkbox, Input], componentProperties: { change } },
    );
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    const labels = entries.map((entry) => entry.label);
    for (const label of ['Accept terms and conditions', 'Send me the newsletter', 'Nickname']) {
      expect(labels, `${label} is missing from the snapshot`).toContain(label);
    }

    const result = await agent.act({
      steps: [
        { ref: 'Accept terms and conditions', action: 'setChecked', args: [true] },
        { ref: 'Send me the newsletter', action: 'setChecked', args: [true] },
        { ref: 'Nickname', action: 'setValue', args: ['Ada'] },
      ],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(change).toHaveBeenCalledWith(true);
    expect(screen.getByRole('checkbox', { name: 'Accept terms and conditions' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('checkbox', { name: 'Send me the newsletter' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole<HTMLInputElement>('textbox', { name: 'Nickname' }).value).toBe('Ada');
  });
});

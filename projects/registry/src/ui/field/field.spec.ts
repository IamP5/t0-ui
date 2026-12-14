import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { Input } from '@/components/ui/input/input';
import { Switch } from '@/components/ui/switch/switch';
import {
  Field,
  FieldContent,
  FieldControl,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldTitle,
} from './field';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

const imports = [
  Field,
  FieldContent,
  FieldControl,
  FieldDescription,
  FieldError,
  FieldGroup,
  FieldLabel,
  FieldLegend,
  FieldSeparator,
  FieldSet,
  FieldTitle,
  Input,
  Switch,
];

describe('Field', () => {
  it('names and describes its control, and gives every part its data-slot', async () => {
    await render(
      `<div t0FieldGroup data-testid="group">
         <div t0Field data-testid="field">
           <label t0FieldLabel>Username</label>
           <input t0Input />
           <p t0FieldDescription>Your public name.</p>
         </div>
       </div>`,
      { imports },
    );
    const box = screen.getByRole('textbox', { name: 'Username' });
    expect(box).toHaveAccessibleDescription('Your public name.');
    expect(screen.getByTestId('field')).toHaveAttribute('data-slot', 'field');
    expect(screen.getByTestId('field')).toHaveAttribute('data-orientation', 'vertical');
    expect(screen.getByTestId('group')).toHaveAttribute('data-slot', 'field-group');
    expect(screen.getByText('Username')).toHaveAttribute('data-slot', 'field-label');
    expect(screen.getByText('Your public name.')).toHaveAttribute('data-slot', 'field-description');
  });

  it('shows its error only while invalid, and marks every part', async () => {
    const { rerender } = await render(
      `<div t0Field [invalid]="invalid" data-testid="field">
         <label t0FieldLabel>Email</label>
         <input t0Input />
         <p t0FieldError>Enter an email.</p>
       </div>`,
      { imports, componentProperties: { invalid: undefined as boolean | undefined } },
    );
    expect(screen.getByText('Enter an email.')).not.toBeVisible();
    await rerender({ componentProperties: { invalid: true } });
    const error = screen.getByText('Enter an email.');
    expect(error).toBeVisible();
    expect(error).toHaveAttribute('data-slot', 'field-error');
    expect(screen.getByTestId('field')).toHaveAttribute('data-invalid');
    expect(screen.getByText('Email')).toHaveAttribute('data-invalid');
    expect(screen.getByRole('textbox', { name: 'Email' })).toHaveAccessibleDescription('Enter an email.');
  });

  it('lays a switch beside its content, and a label click toggles it', async () => {
    const user = userEvent.setup();
    await render(
      `<div t0Field orientation="horizontal" data-testid="field">
         <div t0FieldContent data-testid="content">
           <label t0FieldLabel>Weekly digest</label>
           <p t0FieldDescription>Every Monday.</p>
         </div>
         <button t0Switch></button>
       </div>`,
      { imports },
    );
    expect(screen.getByTestId('field')).toHaveAttribute('data-orientation', 'horizontal');
    expect(screen.getByTestId('content')).toHaveAttribute('data-slot', 'field-content');
    const control = screen.getByRole('switch', { name: 'Weekly digest' });
    expect(control).toHaveAccessibleDescription('Every Monday.');
    await user.click(screen.getByText('Weekly digest'));
    expect(control).toHaveAttribute('aria-checked', 'true');
  });

  it('disables every control in a disabled field set, and names the group', async () => {
    await render(
      `<fieldset t0FieldSet disabled>
         <legend t0FieldLegend>Address</legend>
         <div t0Field><label t0FieldLabel>Street</label><input t0Input /></div>
         <div t0Field>
           <label t0FieldLabel>Country</label>
           <select t0FieldControl><option>Portugal</option></select>
         </div>
       </fieldset>`,
      { imports },
    );
    expect(screen.getByRole('group', { name: 'Address' })).toHaveAttribute('data-slot', 'field-set');
    expect(screen.getByText('Address')).toHaveAttribute('data-variant', 'legend');
    expect(screen.getByRole('textbox', { name: 'Street' })).toBeDisabled();
    expect(screen.getByRole('combobox', { name: 'Country' })).toBeDisabled();
  });

  it('lets a user class win on the field and its parts', async () => {
    await render(
      `<div t0Field class="gap-6" data-testid="field">
         <label t0FieldLabel class="text-base">Name</label>
         <input t0Input />
         <p t0FieldDescription class="text-xs">Hint</p>
       </div>`,
      { imports },
    );
    expect(screen.getByTestId('field')).toHaveClass('gap-6');
    expect(screen.getByTestId('field')).not.toHaveClass('gap-2');
    expect(screen.getByText('Name')).toHaveClass('text-base');
    expect(screen.getByText('Name')).not.toHaveClass('text-sm');
    expect(screen.getByText('Hint')).not.toHaveClass('text-sm');
  });

  it('titles a choice card, and a click anywhere on the card toggles its control', async () => {
    const user = userEvent.setup();
    await render(
      `<label t0FieldLabel data-testid="card">
         <div t0Field orientation="horizontal">
           <div t0FieldContent>
             <div t0FieldTitle>Kubernetes</div>
             <p t0FieldDescription>Run GPU workloads on a cluster.</p>
           </div>
           <button t0Switch></button>
         </div>
       </label>`,
      { imports },
    );
    expect(screen.getByText('Kubernetes')).toHaveAttribute('data-slot', 'field-label');
    const control = screen.getByRole('switch', { name: /Kubernetes/ });
    await user.click(screen.getByText('Run GPU workloads on a cluster.'));
    expect(control).toHaveAttribute('aria-checked', 'true');
  });

  it('draws a separator line, and shows its words only when it has some', async () => {
    const { rerender } = await render(
      `<div t0FieldSeparator data-testid="separator">@if (words) {<b>{{ words }}</b>}</div>`,
      { imports, componentProperties: { words: '' } },
    );
    const separator = screen.getByTestId('separator');
    const patch = separator.querySelector('[data-slot="field-separator-content"]');
    expect(separator).toHaveAttribute('data-slot', 'field-separator');
    expect(separator).toHaveAttribute('data-content', 'false');
    expect(screen.getByRole('separator')).toHaveAttribute('data-slot', 'separator');
    expect(patch).not.toBeVisible();
    await rerender({ componentProperties: { words: 'Or continue with' } });
    expect(separator).toHaveAttribute('data-content', 'true');
    expect(patch).toBeVisible();
    expect(patch).toHaveTextContent('Or continue with');
  });

  it('lets an agent find the controls of a form by their field labels, and change them', async () => {
    await render(
      `<fieldset t0FieldSet>
         <legend t0FieldLegend>Profile</legend>
         <div t0FieldGroup>
           <div t0Field>
             <label t0FieldLabel>Username</label>
             <input t0Input />
             <p t0FieldDescription>Your public name.</p>
           </div>
           <div t0FieldSeparator>Preferences</div>
           <div t0Field orientation="horizontal">
             <button t0Switch></button>
             <label t0FieldLabel>Weekly digest</label>
           </div>
         </div>
       </fieldset>`,
      { imports },
    );
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map((entry) => [entry.component, entry.label])).toEqual([
      ['input', 'Username'],
      ['switch', 'Weekly digest'],
    ]);

    const result = await agent.act({
      steps: [
        { ref: 'Username', action: 'setValue', args: ['ada'] },
        { ref: 'Weekly digest', action: 'toggle' },
      ],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(screen.getByRole('textbox', { name: 'Username' })).toHaveValue('ada');
    expect(screen.getByRole('switch', { name: 'Weekly digest' })).toHaveAttribute('aria-checked', 'true');
  });
});

describe('FieldError entrance', () => {
  const field = (error: string) => `<div t0Field [invalid]="invalid"><label t0FieldLabel>Name</label><input t0Input />${error}</div>`;
  const error = () => screen.getByText('Taken');

  it('holds an error still that is there at the first render, until it has been hidden once', async () => {
    const { rerender } = await render(field('<p t0FieldError>Taken</p>'), { imports, componentProperties: { invalid: true } });
    expect(error()).toBeVisible();
    expect(error()).not.toHaveAttribute('data-enter');
    await rerender({ componentProperties: { invalid: false } });
    expect(error()).not.toBeVisible();
    await rerender({ componentProperties: { invalid: true } });
    expect(error()).toBeVisible();
    expect(error()).toHaveAttribute('data-enter');
  });

  it('lets an error enter that Angular adds to a field on the page', async () => {
    const { rerender } = await render(field('@if (invalid) { <p t0FieldError>Taken</p> }'), { imports, componentProperties: { invalid: false } });
    await rerender({ componentProperties: { invalid: true } });
    expect(error()).toHaveAttribute('data-enter');
  });
});

describe('Field shake', () => {
  const part = () => screen.getByTestId('field');
  const setUp = (shake: boolean | number) =>
    render('<div t0Field data-testid="field" [shake]="shake"><input t0Input aria-label="Name" /></div>', { imports, componentProperties: { shake } });
  const ended = (name: string) => Object.assign(new Event('animationend', { bubbles: true }), { animationName: name });

  it('is off at the first render, whatever its value, and on after each new count', async () => {
    const { rerender } = await setUp(3);
    expect(part()).not.toHaveAttribute('data-shake');
    await rerender({ componentProperties: { shake: 4 } });
    expect(part()).toHaveAttribute('data-shake');
    part().dispatchEvent(ended('motion-pop'));
    expect(part()).toHaveAttribute('data-shake');
    part().dispatchEvent(ended('motion-shake'));
    expect(part()).not.toHaveAttribute('data-shake');
    await rerender({ componentProperties: { shake: 4 } });
    expect(part()).not.toHaveAttribute('data-shake');
    await rerender({ componentProperties: { shake: 5 } });
    expect(part()).toHaveAttribute('data-shake');
  });

  it('takes a boolean, and does nothing when it goes back to false or to 0', async () => {
    const { rerender } = await setUp(false);
    for (const [shake, on] of [[true, true], [false, false], [1, true], [0, false]] as const) {
      part().dispatchEvent(ended('motion-shake'));
      await rerender({ componentProperties: { shake } });
      expect(part().hasAttribute('data-shake')).toBe(on);
    }
  });
});

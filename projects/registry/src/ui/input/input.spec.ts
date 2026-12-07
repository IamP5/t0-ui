import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule } from '@angular/forms';
import { FormField, disabled, form } from '@angular/forms/signals';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import type { InputValueChange } from '@ui-sdk/angular/input';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field/field';
import { Input } from './input';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

@Component({
  imports: [Input, FormField],
  template: `<label>Name <input t0Input [formField]="profile.name" (beforeValueChange)="before($event)" /></label>`,
})
class SignalFormHost {
  readonly model = signal({ name: 'Ada', locked: false });
  readonly profile = form(this.model, (path) =>
    disabled(path.name, ({ valueOf }) => valueOf(path.locked)),
  );
  readonly sources: string[] = [];
  refuse = false;

  before(change: InputValueChange) {
    this.sources.push(`${change.reason}:${change.source}`);
    if (this.refuse) change.cancel();
  }
}

describe('Input', () => {
  it('renders a named text field wired to its field', async () => {
    await render(
      `<div t0Field>
         <label t0FieldLabel>Email</label>
         <input t0Input type="email" />
         <p t0FieldDescription>For receipts.</p>
       </div>`,
      { imports: [Input, Field, FieldLabel, FieldDescription] },
    );
    const box = screen.getByRole('textbox', { name: 'Email' });
    expect(box).toHaveAccessibleDescription('For receipts.');
    expect(box).toHaveAttribute('data-slot', 'input');
  });

  it('focuses on a label click and takes typing', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    await render(
      `<div t0Field><label t0FieldLabel>Name</label><input t0Input (valueChange)="change($event)" /></div>`,
      { imports: [Input, Field, FieldLabel], componentProperties: { change } },
    );
    await user.click(screen.getByText('Name'));
    const box = screen.getByRole('textbox', { name: 'Name' });
    expect(box).toHaveFocus();
    await user.keyboard('Ada');
    expect(box).toHaveValue('Ada');
    expect(change).toHaveBeenLastCalledWith('Ada');
  });

  it('is disabled by its field and invalid with its field', async () => {
    await render(
      `<div t0Field disabled><label t0FieldLabel>Off</label><input t0Input /></div>
       <div t0Field [invalid]="true">
         <label t0FieldLabel>Bad</label><input t0Input />
         <p t0FieldError [match]="true">Try again.</p>
       </div>`,
      { imports: [Input, Field, FieldLabel, FieldError] },
    );
    expect(screen.getByRole('textbox', { name: 'Off' })).toBeDisabled();
    const bad = screen.getByRole('textbox', { name: 'Bad' });
    expect(bad).toHaveAttribute('aria-invalid', 'true');
    expect(bad).toHaveAccessibleDescription('Try again.');
  });

  it('lets a user class win', async () => {
    await render(`<label>Wide <input t0Input class="h-12 px-4" /></label>`, { imports: [Input] });
    const box = screen.getByRole('textbox', { name: 'Wide' });
    expect(box).toHaveClass('h-12', 'px-4');
    expect(box).not.toHaveClass('h-8');
    expect(box).not.toHaveClass('px-2.5');
  });

  describe('with Signal Forms', () => {
    it('follows the form, the form follows it, and a canceled edit stays out', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(SignalFormHost);
      const host = fixture.componentInstance;
      const box = screen.getByRole('textbox', { name: 'Name' });
      expect(box).toHaveValue('Ada');
      await user.type(box, '!');
      expect(host.model().name).toBe('Ada!');
      host.model.update((value) => ({ ...value, name: 'Grace' }));
      await fixture.whenStable();
      expect(box).toHaveValue('Grace');
      host.refuse = true;
      await user.type(box, 'x');
      expect(host.model().name).toBe('Grace');
      expect(box).toHaveValue('Grace');
    });

    it('takes the disabled state from the form, and marks the field touched on blur', async () => {
      const { fixture } = await render(SignalFormHost);
      const host = fixture.componentInstance;
      const box = screen.getByRole('textbox', { name: 'Name' });
      box.focus();
      box.blur();
      expect(host.profile.name().touched()).toBe(true);
      host.model.update((value) => ({ ...value, locked: true }));
      await fixture.whenStable();
      expect(box).toBeDisabled();
    });

    it('reports an agent edit with source agent', async () => {
      const { fixture } = await render(SignalFormHost);
      const result = await agent.act({ steps: [{ ref: 'Name', action: 'setValue', args: ['Lin'] }] });
      expect(result.ok, result.error?.message).toBe(true);
      expect(fixture.componentInstance.model().name).toBe('Lin');
      expect(fixture.componentInstance.sources).toEqual(['imperative:agent']);
    });
  });

  it.fails(
    'keeps a canceled edit out of a reactive FormControl (Angular DefaultValueAccessor reads the input event before ui-sdk cancels)',
    async () => {
      @Component({
        imports: [Input, ReactiveFormsModule],
        template: `<label>Name <input t0Input [formControl]="name" (beforeValueChange)="$event.cancel()" /></label>`,
      })
      class ReactiveHost {
        readonly name = new FormControl('Ada', { nonNullable: true });
      }
      const user = userEvent.setup();
      const { fixture } = await render(ReactiveHost);
      await user.type(screen.getByRole('textbox', { name: 'Name' }), 'x');
      expect(fixture.componentInstance.name.value).toBe('Ada');
    },
  );

  it('lets an agent find, fill and clear it by name', async () => {
    const change = vi.fn();
    await render(`<label>City <input t0Input (valueChange)="change($event)" /></label>`, {
      imports: [Input],
      componentProperties: { change },
    });
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    const city = entries.find((entry) => entry.label === 'City');
    expect(city, 'City is missing from the snapshot').toMatchObject({ component: 'input' });
    expect(city?.actions).toEqual(expect.arrayContaining(['setValue', 'clear']));
    const box = screen.getByRole('textbox', { name: 'City' });

    const filled = await agent.act({ steps: [{ ref: 'City', action: 'setValue', args: ['Lisbon'] }] });
    expect(filled.ok, filled.error?.message).toBe(true);
    expect(box).toHaveValue('Lisbon');
    expect(change).toHaveBeenLastCalledWith('Lisbon');

    const cleared = await agent.act({ steps: [{ ref: 'City', action: 'clear' }] });
    expect(cleared.ok, cleared.error?.message).toBe(true);
    expect(box).toHaveValue('');
    expect(change).toHaveBeenLastCalledWith('');
  });
});

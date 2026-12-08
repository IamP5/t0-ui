import { Component, signal } from '@angular/core';
import { FormField, disabled, form } from '@angular/forms/signals';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { checkServer } from '@ui-sdk/core/testing';
import { Field, FieldDescription, FieldError, FieldLabel } from '@/components/ui/field/field';
import {
  NativeSelect,
  NativeSelectOptGroup,
  NativeSelectOption,
  NativeSelectWrapper,
  nativeSelect,
  type NativeSelectValueChange,
} from './native-select';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

const PARTS = [NativeSelect, NativeSelectOptGroup, NativeSelectOption, NativeSelectWrapper];
const STATUS = `
  <option t0NativeSelectOption value="">Select status</option>
  <option t0NativeSelectOption value="todo">Todo</option>
  <option t0NativeSelectOption value="done">Done</option>`;
const select = (name: string) => screen.getByRole<HTMLSelectElement>('combobox', { name });

@Component({
  imports: [NativeSelect, NativeSelectOption, NativeSelectWrapper, FormField],
  template: `
    <div t0NativeSelectWrapper>
      <select t0NativeSelect aria-label="Status" [formField]="task.status" (beforeValueChange)="before($event)">${STATUS}</select>
    </div>
  `,
})
class SignalFormHost {
  readonly model = signal({ status: 'todo', locked: false });
  readonly task = form(this.model, (path) => disabled(path.status, ({ valueOf }) => valueOf(path.locked)));
  readonly sources: string[] = [];
  refuse = false;

  before(change: NativeSelectValueChange) {
    this.sources.push(`${change.reason}:${change.source}`);
    if (this.refuse) change.cancel();
  }
}

@Component({
  imports: [NativeSelect, NativeSelectOption],
  template: `
    <select t0NativeSelect aria-label="City" [value]="city()">
      @for (name of cities(); track name) {
        <option t0NativeSelectOption [value]="name">{{ name }}</option>
      }
    </select>
  `,
})
class LoadedOptionsHost {
  readonly city = signal('Lisbon');
  readonly cities = signal<string[]>([]);
}

describe('NativeSelect', () => {
  it('renders a named select with its chevron, wired to its field', async () => {
    await render(
      `<div t0Field name="status">
         <label t0FieldLabel>Status</label>
         <div t0NativeSelectWrapper><select t0NativeSelect>${STATUS}</select></div>
         <p t0FieldDescription>Shown on the board.</p>
       </div>`,
      { imports: [...PARTS, Field, FieldLabel, FieldDescription] },
    );
    const box = select('Status');
    expect(box).toHaveAccessibleDescription('Shown on the board.');
    expect(box).toHaveAttribute('data-slot', 'native-select');
    expect(box).toHaveAttribute('name', 'status');
    const wrapper = box.parentElement!;
    expect(wrapper).toHaveAttribute('data-slot', 'native-select-wrapper');
    expect(wrapper.querySelector('svg[data-slot="native-select-icon"]')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('option', { name: 'Todo' })).toHaveAttribute('data-slot', 'native-select-option');
  });

  it('focuses on a label click and reports the option a person picks', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    await render(
      `<div t0Field><label t0FieldLabel>Status</label><select t0NativeSelect (valueChange)="change($event)">${STATUS}</select></div>`,
      { imports: [...PARTS, Field, FieldLabel], componentProperties: { change } },
    );
    await user.click(screen.getByText('Status'));
    const box = select('Status');
    expect(box).toHaveFocus();
    await user.selectOptions(box, 'Done');
    expect(box).toHaveValue('done');
    expect(change).toHaveBeenCalledExactlyOnceWith('done');
  });

  it('starts on `defaultValue`, and on the first option without one', async () => {
    await render(
      `<select t0NativeSelect aria-label="Preset" defaultValue="done">${STATUS}</select>
       <select t0NativeSelect aria-label="Plain">${STATUS}</select>`,
      { imports: PARTS },
    );
    expect(select('Preset')).toHaveValue('done');
    expect(select('Plain')).toHaveValue('');
  });

  it('follows a bound value, also when its options render later', async () => {
    const { fixture } = await render(LoadedOptionsHost);
    const host = fixture.componentInstance;
    host.cities.set(['Porto', 'Lisbon', 'Faro']);
    await fixture.whenStable();
    expect(select('City')).toHaveValue('Lisbon');
    host.city.set('Faro');
    await fixture.whenStable();
    expect(select('City')).toHaveValue('Faro');
  });

  it('keeps the current option when a change is canceled', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    await render(
      `<select t0NativeSelect aria-label="Status" defaultValue="todo" (beforeValueChange)="$event.cancel()" (valueChange)="change($event)">${STATUS}</select>`,
      { imports: PARTS, componentProperties: { change } },
    );
    await user.selectOptions(select('Status'), 'Done');
    expect(select('Status')).toHaveValue('todo');
    expect(change).not.toHaveBeenCalled();
  });

  it('is disabled by its input and by its field, and invalid with its field', async () => {
    await render(
      `<div t0NativeSelectWrapper><select t0NativeSelect disabled aria-label="Own">${STATUS}</select></div>
       <div t0Field disabled><label t0FieldLabel>Off</label><select t0NativeSelect>${STATUS}</select></div>
       <div t0Field [invalid]="true">
         <label t0FieldLabel>Bad</label><select t0NativeSelect>${STATUS}</select>
         <p t0FieldError [match]="true">Pick one.</p>
       </div>
       <select t0NativeSelect aria-label="On">${STATUS}</select>`,
      { imports: [...PARTS, Field, FieldLabel, FieldError] },
    );
    expect(select('Own')).toBeDisabled();
    expect(select('Own')).toHaveAttribute('data-disabled', '');
    expect(select('Off')).toBeDisabled();
    expect(select('Bad')).toHaveAttribute('aria-invalid', 'true');
    expect(select('Bad')).toHaveAccessibleDescription('Pick one.');
    expect(select('On')).toBeEnabled();
    expect(select('On')).not.toHaveAttribute('data-disabled');
    expect(select('On')).not.toHaveAttribute('aria-invalid');
  });

  it('takes its size from the wrapper', async () => {
    await render(
      `<div t0NativeSelectWrapper size="sm"><select t0NativeSelect aria-label="Small">${STATUS}</select></div>
       <div t0NativeSelectWrapper><select t0NativeSelect aria-label="Regular">${STATUS}</select></div>`,
      { imports: PARTS },
    );
    expect(select('Small')).toHaveAttribute('data-size', 'sm');
    expect(select('Small').parentElement).toHaveAttribute('data-size', 'sm');
    expect(select('Small')).not.toHaveAttribute('size');
    expect(select('Regular')).toHaveAttribute('data-size', 'default');
  });

  it('lets a user class win on each part', async () => {
    await render(
      `<div t0NativeSelectWrapper class="w-full">
         <select t0NativeSelect aria-label="Wide" class="h-12 ps-4">
           <optgroup t0NativeSelectOptGroup label="Open" class="bg-muted">
             <option t0NativeSelectOption value="todo" class="text-primary">Todo</option>
           </optgroup>
         </select>
       </div>`,
      { imports: PARTS },
    );
    const box = select('Wide');
    expect(box).toHaveClass('h-12', 'ps-4');
    expect(box).not.toHaveClass('h-8');
    expect(box).not.toHaveClass('ps-2.5');
    expect(box.parentElement).toHaveClass('w-full');
    expect(box.parentElement).not.toHaveClass('w-fit');
    expect(screen.getByRole('group', { name: 'Open' })).toHaveClass('bg-muted');
    expect(screen.getByRole('group', { name: 'Open' })).not.toHaveClass('bg-[Canvas]');
    expect(screen.getByRole('option', { name: 'Todo' })).toHaveClass('text-primary');
    expect(screen.getByRole('option', { name: 'Todo' })).not.toHaveClass('text-[CanvasText]');
  });

  describe('with Signal Forms', () => {
    it('follows the form, the form follows it, and a canceled pick stays out', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(SignalFormHost);
      const host = fixture.componentInstance;
      const box = select('Status');
      expect(box).toHaveValue('todo');
      await user.selectOptions(box, 'Done');
      expect(host.model().status).toBe('done');
      host.model.update((value) => ({ ...value, status: '' }));
      await fixture.whenStable();
      expect(box).toHaveValue('');
      host.refuse = true;
      await user.selectOptions(box, 'Todo');
      expect(host.model().status).toBe('');
      expect(box).toHaveValue('');
      expect(host.sources.map((source) => source.split(':')[0])).toEqual(['input-change', 'input-change']);
    });

    it('takes the disabled state from the form, and marks the field touched on blur', async () => {
      const { fixture } = await render(SignalFormHost);
      const host = fixture.componentInstance;
      const box = select('Status');
      box.focus();
      box.blur();
      expect(host.task.status().touched()).toBe(true);
      host.model.update((value) => ({ ...value, locked: true }));
      await fixture.whenStable();
      expect(box).toBeDisabled();
    });

    it('reports an agent pick with source agent', async () => {
      const { fixture } = await render(SignalFormHost);
      const result = await agent.act({ steps: [{ ref: 'Status', action: 'setValue', args: ['Done'] }] });
      expect(result.ok, result.error?.message).toBe(true);
      expect(fixture.componentInstance.model().status).toBe('done');
      expect(fixture.componentInstance.sources).toEqual(['imperative:agent']);
    });
  });

  it('lets an agent find it by name, read its options and pick one', async () => {
    const change = vi.fn();
    await render(
      `<div t0NativeSelectWrapper>
         <select t0NativeSelect aria-label="Status" (valueChange)="change($event)">
           ${STATUS}
           <option t0NativeSelectOption value="archived" disabled>Archived</option>
         </select>
       </div>
       <select aria-label="Plain"><option>One</option></select>`,
      { imports: PARTS, componentProperties: { change } },
    );
    const entries = agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    // A select with no ui-sdk part on it is not in the snapshot. This one is, through its primitive.
    expect(entries.map((entry) => entry.label)).toEqual(['Status']);
    expect(entries[0]).toMatchObject({
      component: 'native-select',
      value: '',
      actions: ['setValue'],
      items: [
        { value: '', label: 'Select status' },
        { value: 'todo', label: 'Todo' },
        { value: 'done', label: 'Done' },
      ],
    });

    const picked = await agent.act({ steps: [{ ref: 'Status', action: 'setValue', args: ['Done'] }] });
    expect(picked.ok, picked.error?.message).toBe(true);
    expect(select('Status')).toHaveValue('done');
    expect(change).toHaveBeenCalledExactlyOnceWith('done');

    const unknown = await agent.act({ steps: [{ ref: 'Status', action: 'setValue', args: ['Archived'] }] });
    expect(unknown.ok).toBe(false);
    expect(unknown.error?.message).toContain('No item "Archived" in Status');
    expect(select('Status')).toHaveValue('done');
  });

  it('keeps the option when the app cancels an agent pick', async () => {
    await render(
      `<select t0NativeSelect aria-label="Status" defaultValue="todo" (beforeValueChange)="$event.source === 'agent' && $event.cancel()">${STATUS}</select>`,
      { imports: PARTS },
    );
    const result = await agent.act({ steps: [{ ref: 'Status', action: 'setValue', args: ['Done'] }] });
    expect(result.ok).toBe(false);
    expect(select('Status')).toHaveValue('todo');
  });

  it('refuses a value that is not one of its options when code sets it', async () => {
    const { fixture } = await render(`<select t0NativeSelect aria-label="Status">${STATUS}</select>`, { imports: PARTS });
    const part = fixture.debugElement.children[0]!.injector.get(NativeSelect);
    expect(() => part.handle.api.setValue('nope')).toThrow('No option "nope". Options: Select status, Todo, Done.');
    expect(part.handle.api.setValue('todo')).toBe(true);
    await fixture.whenStable();
    expect(select('Status')).toHaveValue('todo');
  });

  it('renders the same attributes on a server', () => {
    const html = checkServer(nativeSelect, { defaultValue: 'todo', disabled: true }, `<root><option>Todo</option></root>`);
    expect(html).toContain('data-slot="native-select"');
    expect(html).toContain('data-slot="native-select-option"');
    expect(html).toContain('data-disabled');
  });
});

import { Component, signal } from '@angular/core';
import { FormField, disabled, form, readonly } from '@angular/forms/signals';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { Field, FieldError, FieldLabel } from '@/components/ui/field/field';
import {
  InlineEdit,
  InlineEditCancel,
  InlineEditInput,
  InlineEditPreview,
  InlineEditSubmit,
  type InlineEditEditingChange,
  type InlineEditValueChange,
} from './inline-edit';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();
const entries = () => agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));
const act = async (ref: string, action: string, ...args: unknown[]) => {
  const result = await agent.act({ steps: [{ ref, action, args }] });
  expect(result.ok, result.error?.message).toBe(true);
};

const imports = [InlineEdit, InlineEditCancel, InlineEditInput, InlineEditPreview, InlineEditSubmit];
const parts = `
  <button t0InlineEditPreview></button>
  <input t0InlineEditInput name="name" />
  <button t0InlineEditSubmit>Save</button>
  <button t0InlineEditCancel>Cancel</button>`;
const edit = (attributes = 'defaultValue="Ada"') => `<div t0InlineEdit aria-label="Name" ${attributes}>${parts}</div><button>After</button>`;
const root = () => document.querySelector<HTMLElement>('[t0InlineEdit]')!;
const preview = () => document.querySelector<HTMLButtonElement>('button[t0InlineEditPreview]')!;
const field = () => document.querySelector<HTMLInputElement>('input[t0InlineEditInput]')!;
const editing = () => root().hasAttribute('data-editing');

@Component({
  imports: [...imports, FormField],
  template: `
    <div t0InlineEdit aria-label="Name" [formField]="profile.name" [readOnly]="profile.name().readonly()" (touch)="touches = touches + 1">${parts}</div>
    <button>After</button>
  `,
})
class SignalFormHost {
  readonly model = signal({ name: 'Ada', locked: false, kept: false });
  readonly profile = form(this.model, (path) => {
    disabled(path.name, ({ valueOf }) => valueOf(path.locked));
    readonly(path.name, ({ valueOf }) => valueOf(path.kept));
  });
  touches = 0;
}

@Component({
  imports: [...imports, Field, FieldError, FieldLabel],
  template: `
    <div t0Field [invalid]="invalid()" [disabled]="off()">
      <label t0FieldLabel>City</label>
      <div t0InlineEdit defaultValue="Lisbon" (beforeValueChange)="check($event)" (editingChange)="invalid.set(false)">${parts}</div>
      @if (invalid()) {
        <p t0FieldError>Enter a city.</p>
      }
    </div>
  `,
})
class FieldHost {
  readonly invalid = signal(false);
  readonly off = signal(false);

  check(change: InlineEditValueChange) {
    if (change.value) return;
    change.cancel();
    this.invalid.set(true);
  }
}

describe('InlineEdit', () => {
  it('shows its value as a button named by the group and the value, and the field out of reach', async () => {
    await render(edit(), { imports });
    expect(screen.getByRole('group', { name: 'Name' })).toBe(root());
    expect(preview()).toHaveTextContent('Ada');
    expect(preview()).toHaveAccessibleName('Name Ada');
    expect(field()).toHaveValue('Ada');
    expect(field()).toHaveAccessibleName('Name');
    expect(field().closest('[inert]')).toHaveAttribute('aria-hidden', 'true');
    expect(preview().closest('[inert]')).toBeNull();
    for (const button of [screen.getByText('Save'), screen.getByText('Cancel')]) {
      expect(button).toHaveAttribute('inert');
      expect(button).toHaveAttribute('aria-hidden', 'true');
    }
  });

  it('edits with a press on the text, and Enter saves and returns focus to it', async () => {
    const user = userEvent.setup();
    const values: string[] = [];
    await render(edit('defaultValue="Ada" (valueChange)="values.push($event)"'), { imports, componentProperties: { values } });
    await user.click(preview());
    expect([editing(), document.activeElement]).toEqual([true, field()]);
    expect([field().selectionStart, field().selectionEnd]).toEqual([0, 3]);
    expect(preview().closest('[inert]')).not.toBeNull();
    expect(screen.getByText('Save')).not.toHaveAttribute('inert');
    await user.keyboard('Grace');
    expect([values, preview().textContent]).toEqual([[], 'Ada']);
    await user.keyboard('{Enter}');
    expect([editing(), document.activeElement, values, preview().textContent]).toEqual([false, preview(), ['Grace'], 'Grace']);
  });

  it('Escape puts the old text back, in the text and in the field', async () => {
    const user = userEvent.setup();
    const heard: string[] = [];
    await render(`<div (keydown)="heard.push($event.key)">${edit()}</div>`, { imports, componentProperties: { heard } });
    await user.click(preview());
    await user.keyboard('x{Escape}');
    expect([editing(), document.activeElement, preview().textContent, field().value]).toEqual([false, preview(), 'Ada', 'Ada']);
    // The dialog around it does not hear the key.
    expect(heard).toEqual(['x']);
    await user.keyboard('{Escape}');
    expect(heard).toEqual(['x', 'Escape']);
  });

  it('saves when focus leaves it, and not when focus goes to its own buttons', async () => {
    const user = userEvent.setup();
    await render(edit(), { imports });
    await user.click(preview());
    await user.keyboard('Grace');
    await user.tab();
    expect([editing(), document.activeElement]).toEqual([true, screen.getByText('Save')]);
    await user.tab();
    await user.tab();
    expect([editing(), document.activeElement, preview().textContent]).toEqual([false, screen.getByText('After'), 'Grace']);
  });

  it('keeps the field open when the window loses focus', async () => {
    const user = userEvent.setup();
    await render(edit(), { imports });
    await user.click(preview());
    const focus = vi.spyOn(document, 'hasFocus').mockReturnValue(false);
    field().dispatchEvent(new FocusEvent('focusout', { bubbles: true }));
    expect(editing()).toBe(true);
    focus.mockRestore();
  });

  it('keeps the field open when focus leaves with submitOnBlur off', async () => {
    const user = userEvent.setup();
    await render(edit('defaultValue="Ada" [submitOnBlur]="false"'), { imports });
    await user.click(preview());
    await user.keyboard('Grace');
    await user.click(screen.getByText('After'));
    expect([editing(), field().value, preview().textContent]).toEqual([true, 'Grace', 'Ada']);
  });

  it('saves and cancels with its buttons, which keep focus in the field until then', async () => {
    const user = userEvent.setup();
    await render(edit(), { imports });
    await user.click(preview());
    await user.keyboard('Grace');
    await user.click(screen.getByText('Cancel'));
    expect([editing(), preview().textContent, document.activeElement]).toEqual([false, 'Ada', preview()]);
    await user.click(preview());
    await user.keyboard('Grace');
    await user.click(screen.getByText('Save'));
    expect([editing(), preview().textContent, document.activeElement]).toEqual([false, 'Grace', preview()]);
  });

  it('does not submit the form around it with Enter, submits its value, and follows a reset', async () => {
    const user = userEvent.setup();
    const submits: unknown[] = [];
    await render(`<form (submit)="submits.push($event); $event.preventDefault()">${edit()}</form>`, {
      imports,
      componentProperties: { submits },
    });
    const form = document.querySelector('form')!;
    await user.click(preview());
    await user.keyboard('Grace{Enter}');
    expect([submits, new FormData(form).get('name')]).toEqual([[], 'Grace']);
    form.reset();
    await vi.waitFor(() => expect([preview().textContent, field().value]).toEqual(['Ada', 'Ada']));
  });

  it('returns to a bound value that a reset does not change', async () => {
    const value = signal('Ada');
    await render(`<form><div t0InlineEdit aria-label="Name" [(value)]="value">${parts}</div></form>`, { imports, componentProperties: { value } });
    value.set('Grace');
    await vi.waitFor(() => expect(preview()).toHaveTextContent('Grace'));
    document.querySelector('form')!.reset();
    await vi.waitFor(() => expect([value(), preview().textContent, field().value]).toEqual(['Ada', 'Ada', 'Ada']));
  });

  it('keeps the field open for a text that is refused, and says why each change came', async () => {
    const user = userEvent.setup();
    const reasons: string[] = [];
    await render(edit('defaultValue="Ada" (beforeValueChange)="value($event)" (beforeEditingChange)="editing($event)"'), {
      imports,
      componentProperties: {
        value: (change: InlineEditValueChange) => {
          reasons.push(`${change.value}:${change.reason}`);
          if (change.value === 'no') change.cancel();
        },
        editing: (change: InlineEditEditingChange) => reasons.push(`${change.value}:${change.reason}`),
      },
    });
    await user.click(preview());
    await user.keyboard('no{Enter}');
    expect([editing(), document.activeElement, preview().textContent]).toEqual([true, field(), 'Ada']);
    await user.keyboard('t{Enter}');
    expect([editing(), preview().textContent]).toEqual([false, 'not']);
    await user.click(preview());
    await user.keyboard('{Escape}');
    expect(reasons).toEqual([
      'true:preview-press',
      'no:enter-key',
      'not:enter-key',
      'false:enter-key',
      'true:preview-press',
      'false:escape-key',
    ]);
  });

  it('emits no value for a text nobody changed', async () => {
    const user = userEvent.setup();
    const values: string[] = [];
    await render(edit('defaultValue="Ada" (valueChange)="values.push($event)"'), { imports, componentProperties: { values } });
    await user.click(preview());
    await user.keyboard('{Enter}');
    expect([values, editing()]).toEqual([[], false]);
  });

  it('is driven by its inputs and by its methods', async () => {
    const value = signal('Ada');
    const open = signal(false);
    const { fixture } = await render(
      `<div t0InlineEdit #name="t0InlineEdit" aria-label="Name" [(value)]="value" [(editing)]="open">${parts}</div>
       <button (click)="name.edit()">Edit</button>`,
      { imports, componentProperties: { value, open } },
    );
    open.set(true);
    await fixture.whenStable();
    expect([editing(), document.activeElement]).toEqual([true, field()]);
    open.set(false);
    value.set('Grace');
    await fixture.whenStable();
    expect([editing(), preview().textContent, field().value]).toEqual([false, 'Grace', 'Grace']);
    await userEvent.setup().click(screen.getByText('Edit'));
    expect([open(), document.activeElement]).toEqual([true, field()]);
  });

  it('starts in the field with defaultEditing, and takes no focus', async () => {
    await render(edit('defaultValue="Ada" defaultEditing'), { imports });
    expect([editing(), document.activeElement]).toEqual([true, document.body]);
  });

  it('shows the placeholder for an empty value, in the text and in the field', async () => {
    await render(edit('placeholder="Add a name"'), { imports });
    expect(preview()).toHaveTextContent('Add a name');
    expect(preview()).toHaveAttribute('data-placeholder');
    expect(field()).toHaveAttribute('placeholder', 'Add a name');
  });

  it('cannot be edited while it is disabled', async () => {
    const user = userEvent.setup();
    await render(edit('defaultValue="Ada" disabled'), { imports });
    await user.click(preview());
    expect([editing(), preview().disabled, field().disabled]).toEqual([false, true, true]);
  });

  describe('starts from the value as it is', () => {
    const bound = async (attributes: string) => {
      const [value, open, values] = [signal('Ada'), signal(false), [] as string[]];
      const { fixture } = await render(edit(attributes), { imports, componentProperties: { value, open, values } });
      return { value, open, values, user: userEvent.setup(), stable: () => fixture.whenStable() };
    };

    it('when the app opens it after a change of the value', async () => {
      const { value, open, stable } = await bound('[value]="value()" [editing]="open()"');
      value.set('Grace');
      await stable();
      open.set(true);
      await stable();
      expect(field()).toHaveValue('Grace');
    });

    it('when the value comes while the field is open and nobody has typed', async () => {
      const { value, values, user, stable } = await bound('[value]="value()" (valueChange)="values.push($event)" defaultEditing');
      value.set('Grace');
      await stable();
      expect(field()).toHaveValue('Grace');
      field().focus();
      await user.tab();
      await user.tab();
      await user.tab();
      expect([editing(), values]).toEqual([false, []]);
    });

    it('when the app closes it and opens it again after somebody typed', async () => {
      const { open, user, stable } = await bound('defaultValue="Ada" [editing]="open()"');
      const set = (next: boolean) => (open.set(next), stable());
      await set(true);
      await user.type(field(), 'x');
      await set(false);
      await set(true);
      expect(field()).toHaveValue('Ada');
    });

    it('and keeps what somebody typed when the value changes', async () => {
      const { value, user, stable } = await bound('[value]="value()" defaultEditing');
      await user.clear(field());
      await user.keyboard('Alan');
      value.set('Grace');
      await stable();
      expect(field()).toHaveValue('Alan');
    });
  });

  it.each(['disabled', 'readOnly'])('ends an edit without saving when it becomes %s', async (state) => {
    const user = userEvent.setup();
    const [off, values, edits] = [signal(false), [] as string[], [] as boolean[]];
    const { fixture } = await render(edit(`defaultValue="Ada" [submitOnBlur]="false" [${state}]="off()" (valueChange)="values.push($event)" (editingChange)="edits.push($event)"`), {
      imports,
      componentProperties: { off, values, edits },
    });
    await user.click(preview());
    await user.keyboard('Grace');
    off.set(true);
    await fixture.whenStable();
    expect([editing(), preview().textContent, values, edits]).toEqual([false, 'Ada', [], [true, false]]);
  });

  it('stays readable and in the tab order while it is read-only, and cannot be edited', async () => {
    const user = userEvent.setup();
    await render(edit('defaultValue="Ada" readOnly'), { imports });
    await user.tab();
    expect(preview()).toHaveFocus();
    await user.keyboard('{Enter}');
    await user.click(preview());
    expect(editing()).toBe(false);
  });

  it('opens and shows the message of the browser when its form finds it empty, after the first wrong field', async () => {
    const report = vi.spyOn(HTMLInputElement.prototype, 'reportValidity');
    const required = (name: string) => edit().replace('defaultValue="Ada"', '').replace('name="name"', `name="${name}" required`);
    const { container } = await render(`<form>${required('first')}${required('second')}</form>`, { imports });
    const roots = [...container.querySelectorAll('[t0InlineEdit]')];
    expect(document.querySelector('form')!.checkValidity()).toBe(false);
    await vi.waitFor(() => expect(document.activeElement).toBe(field()));
    expect(roots.map((one) => one.hasAttribute('data-editing'))).toEqual([true, false]);
    expect(report.mock.contexts).toEqual([field()]);
    report.mockRestore();
  });

  it('takes its name, its description and its state from a field around it, and edits for a press on the label', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(FieldHost);
    expect(screen.getByRole('group', { name: 'City' })).toBe(root());
    expect(preview()).toHaveAccessibleName('City Lisbon');
    await user.click(screen.getByText('City'));
    expect([editing(), document.activeElement]).toEqual([true, field()]);
    await user.clear(field());
    await user.keyboard('{Enter}');
    expect([editing(), field().getAttribute('aria-invalid')]).toEqual([true, 'true']);
    expect(field()).toHaveAccessibleDescription('Enter a city.');
    await user.keyboard('{Escape}');
    expect([editing(), field().getAttribute('aria-invalid')]).toEqual([false, null]);
    fixture.componentInstance.off.set(true);
    await fixture.whenStable();
    expect([preview().disabled, field().disabled]).toEqual([true, true]);
  });

  it('binds to Signal Forms with formField', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(SignalFormHost);
    const host = fixture.componentInstance;
    await user.click(preview());
    await user.keyboard('Grace');
    expect([host.model().name, host.touches]).toEqual(['Ada', 0]);
    await user.click(screen.getByText('After'));
    expect([host.model().name, host.touches, host.profile.name().touched()]).toEqual(['Grace', 1, true]);
    host.model.set({ name: 'Ada', locked: true, kept: false });
    await fixture.whenStable();
    expect([preview().textContent, preview().disabled]).toEqual(['Ada', true]);
    host.model.set({ name: 'Ada', locked: false, kept: true });
    await fixture.whenStable();
    expect([root().hasAttribute('data-readonly'), field().readOnly, preview().disabled]).toEqual([true, true, false]);
  });

  it('is found by its name and driven by an agent', async () => {
    await render(edit(), { imports });
    expect(entries().map(({ component, label }) => [component, label]).slice(0, 2)).toEqual([
      ['inline-edit', 'Name'],
      ['button', 'Name Ada'],
    ]);
    expect(entries()[0]).toMatchObject({ value: 'Ada', editing: false });
    await act('Name', 'edit');
    expect(editing()).toBe(true);
    await act('Name', 'setValue', 'Alan');
    expect([field().value, entries()[0]]).toMatchObject(['Alan', { component: 'inline-edit', editing: true }]);
    await act('Name', 'submit');
    expect([editing(), preview().textContent]).toEqual([false, 'Alan']);
    await act('Name Alan', 'press');
    await act('Name', 'setValue', 'Grace');
    await act('Cancel', 'press');
    expect([editing(), preview().textContent]).toEqual([false, 'Alan']);
  });
});

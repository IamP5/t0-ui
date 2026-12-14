import { Component, signal } from '@angular/core';
import { FormField, disabled, form } from '@angular/forms/signals';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { settle } from '@ui-sdk/core/testing';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { PopupLazy } from '@/lib/popup';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectHighlight,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from './select';

const imports = [
  Select,
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectHighlight,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
];

const fruitSelect = ({ root = 'placeholder="Select a fruit"', trigger = '', content = '' } = {}) => `
  <ng-container t0Select ${root}>
    <button t0SelectTrigger aria-label="Fruit" ${trigger}><span t0SelectValue></span></button>
    <div t0SelectContent ${content}>
      <div t0SelectGroup>
        <div t0SelectGroupLabel>Fruits</div>
        <div t0SelectItem value="apple">Apple</div>
        <div t0SelectItem value="banana" disabled>Banana</div>
        <div t0SelectItem value="cherry">Cherry</div>
      </div>
      <div t0SelectSeparator></div>
      <div t0SelectGroup>
        <div t0SelectGroupLabel>Vegetables</div>
        <div t0SelectItem value="carrot">Carrot</div>
      </div>
    </div>
  </ng-container>`;

const setup = async (options?: Parameters<typeof fruitSelect>[0]) => {
  const user = userEvent.setup();
  await render(fruitSelect(options), { imports });
  return { user, trigger: screen.getByRole('combobox', { name: 'Fruit' }) };
};

@Component({
  imports: [FormField, Select, SelectContent, SelectItem, SelectTrigger, SelectValue],
  template: `
    <button>Before</button>
    <ng-container t0Select [formField]="order.fruit" (beforeValueChange)="sources.push($event.reason + ':' + $event.source)">
      <button t0SelectTrigger aria-label="Fruit"><span t0SelectValue></span></button>
      <div t0SelectContent>
        <div t0SelectItem value="apple">Apple</div>
        <div t0SelectItem value="cherry">Cherry</div>
      </div>
    </ng-container>
  `,
})
class SignalFormHost {
  readonly model = signal({ fruit: null as string | null, locked: false });
  readonly order = form(this.model, (path) =>
    disabled(path.fruit, ({ valueOf }) => valueOf(path.locked)),
  );
  readonly sources: string[] = [];
}

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

describe('Select', () => {
  it('renders a named combobox that shows the placeholder, with its list closed', async () => {
    const { trigger } = await setup();
    expect(trigger).toHaveTextContent('Select a fruit');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(trigger).toHaveAttribute('data-placeholder');
    expect(trigger).toHaveAttribute('data-size', 'default');
    expect(trigger.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('writes no mark of the highlight in a list without one', async () => {
    const { user, trigger } = await setup();
    await user.click(trigger);
    await settle();
    expect(screen.getByRole('option', { name: 'Apple' })).toHaveFocus();
    expect(document.querySelector('[data-highlight], [data-highlight-target], [data-slot="select-highlight-item"]')).toBeNull();
  });

  it.each(['', '[virtualFocus]="true"'])('puts its highlight behind the highlighted option, and takes it away with the list: %s', async (root) => {
    const user = userEvent.setup();
    await render(
      `<ng-container t0Select ${root}>
        <button t0SelectTrigger aria-label="Fruit"><span t0SelectValue></span></button>
        <div t0SelectContent>
          <span t0SelectHighlight class="bg-primary"></span>
          <div t0SelectItem value="apple">Apple</div>
          <div t0SelectItem value="banana" disabled>Banana</div>
          <div t0SelectItem value="cherry">Cherry</div>
        </div>
      </ng-container>`,
      { imports },
    );
    const targets = () => [...document.querySelectorAll('[data-highlight-target]')].map((row) => row.textContent!.trim());
    const fill = document.querySelector('[data-slot="select-highlight-item"]')!;
    expect(fill).toHaveAttribute('aria-hidden', 'true');
    expect(fill).toHaveClass('bg-primary');
    expect(fill).not.toHaveClass('bg-accent');
    await user.click(screen.getByRole('combobox', { name: 'Fruit' }));
    await settle();
    expect(targets()).toEqual(['Apple']);
    await user.keyboard('{ArrowDown}');
    await settle();
    expect(targets()).toEqual(['Cherry']);
    expect(screen.getAllByRole('option')).toHaveLength(3);
  });

  it('draws in a check that is set while the list is open, and not one that was set before', async () => {
    const user = userEvent.setup();
    await render(fruitSelect({ root: 'multiple [defaultValue]="[\'apple\']"' }), { imports });
    await user.click(screen.getByRole('combobox', { name: 'Fruit' }));
    await settle();
    const check = (name: string) => screen.getByRole('option', { name }).querySelector('[data-slot="select-item-indicator"]');
    expect(check('Apple')).toHaveClass('motion-wipe', 'data-starting-style:opacity-100!');
    await user.click(screen.getByRole('option', { name: 'Cherry' }));
    await user.click(screen.getByRole('option', { name: 'Apple' }));
    await user.click(screen.getByRole('option', { name: 'Apple' }));
    await settle();
    for (const name of ['Apple', 'Cherry']) {
      expect(check(name)).toHaveClass('motion-wipe');
      expect(check(name)).not.toHaveClass('data-starting-style:opacity-100!');
    }
  });

  it('has the whole check at once in a list that takes one value, which closes as a row is chosen', async () => {
    const user = userEvent.setup();
    await render(fruitSelect(), { imports });
    await user.click(screen.getByRole('combobox', { name: 'Fruit' }));
    await user.click(screen.getByRole('option', { name: 'Cherry' }));
    await user.click(screen.getByRole('combobox', { name: 'Fruit' }));
    await settle();
    const check = screen.getByRole('option', { name: 'Cherry' }).querySelector('[data-slot="select-item-indicator"]');
    expect(check).toHaveClass('data-starting-style:opacity-100!');
  });

  it('opens a list of options in named groups', async () => {
    const { user, trigger } = await setup();
    await user.click(trigger);
    await settle();
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    const fruits = screen.getByRole('group', { name: 'Fruits' });
    expect(within(fruits).getAllByRole('option').map((option) => option.textContent?.trim())).toEqual([
      'Apple',
      'Banana',
      'Cherry',
    ]);
    expect(within(screen.getByRole('group', { name: 'Vegetables' })).getByRole('option')).toHaveTextContent('Carrot');
    expect(screen.getByRole('option', { name: 'Banana' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('chooses an option with a click, shows it in the trigger and marks it', async () => {
    const { user, trigger } = await setup();
    await user.click(trigger);
    await settle();
    await user.click(screen.getByRole('option', { name: 'Cherry' }));
    await settle();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(trigger).toHaveTextContent('Cherry');
    expect(trigger).not.toHaveAttribute('data-placeholder');
    expect(trigger).toHaveFocus();

    await user.click(trigger);
    await settle();
    const cherry = screen.getByRole('option', { name: 'Cherry' });
    expect(cherry).toHaveAttribute('aria-selected', 'true');
    expect(cherry.querySelector('[data-slot="select-item-indicator"] svg')).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Apple' }).querySelector('[data-slot="select-item-indicator"]')).toBeNull();
  });

  it('works from the keyboard: Enter opens, arrows skip the disabled option, Enter chooses', async () => {
    const { user, trigger } = await setup();
    trigger.focus();
    await user.keyboard('{Enter}');
    await settle();
    expect(screen.getByRole('option', { name: 'Apple' })).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('option', { name: 'Cherry' })).toHaveFocus();
    await user.keyboard('{Enter}');
    await settle();
    expect(trigger).toHaveTextContent('Cherry');
    expect(trigger).toHaveFocus();
  });

  it('closes with Escape without choosing, and puts focus back on the trigger', async () => {
    const { user, trigger } = await setup();
    await user.click(trigger);
    await settle();
    await user.keyboard('{ArrowDown}{Escape}');
    await settle();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(trigger).toHaveTextContent('Select a fruit');
    expect(trigger).toHaveFocus();
  });

  it('shows a default value and cannot be opened while disabled', async () => {
    const { user, trigger } = await setup({ root: 'defaultValue="cherry" disabled' });
    expect(trigger).toHaveTextContent('Cherry');
    expect(trigger).toBeDisabled();
    await user.click(trigger);
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('takes a size, says whether the list opens over the trigger, and lets a user class win', async () => {
    const { user, trigger } = await setup({
      trigger: 'size="sm" class="w-full"',
      content: 'alignItemWithTrigger class="min-w-48"',
    });
    expect(trigger).toHaveAttribute('data-size', 'sm');
    expect(trigger).toHaveClass('w-full');
    expect(trigger).not.toHaveClass('w-fit');
    await user.click(trigger);
    await settle();
    const list = screen.getByRole('listbox');
    expect(list).toHaveAttribute('data-align-trigger', 'true');
    expect(list).toHaveClass('min-w-48');
    expect(list).not.toHaveClass('min-w-36');
  });

  it('puts focus where initialFocus and finalFocus say when the list opens and closes', async () => {
    const user = userEvent.setup();
    await render(`${fruitSelect({ content: 'initialFocus="content" finalFocus="#next"' })}<button id="next">Next</button>`, { imports });
    await user.click(screen.getByRole('combobox', { name: 'Fruit' }));
    await settle();
    expect(screen.getByRole('listbox')).toHaveFocus();
    await user.keyboard('{Escape}');
    await settle();
    expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
  });

  it('is named by the label of its field and reads as invalid inside an invalid field', async () => {
    await render(
      `<div t0Field [invalid]="true">
        <label t0FieldLabel>Fruit</label>
        <ng-container t0Select>
          <button t0SelectTrigger><span t0SelectValue></span></button>
          <div t0SelectContent><div t0SelectItem value="apple">Apple</div></div>
        </ng-container>
      </div>`,
      { imports: [...imports, Field, FieldLabel] },
    );
    expect(screen.getByRole('combobox', { name: 'Fruit' })).toHaveAttribute('aria-invalid', 'true');
  });

  it('renders lazy content on the first open, and shows a label from `items` before that', async () => {
    const user = userEvent.setup();
    await render(
      `<ng-container t0Select [items]="[{ value: 'apple', label: 'Apple' }]" defaultValue="apple">
        <button t0SelectTrigger aria-label="Fruit"><span t0SelectValue></span></button>
        <div t0SelectContent><ng-container *t0PopupLazy><div t0SelectItem value="apple">Apple</div></ng-container></div>
      </ng-container>`,
      { imports: [...imports, PopupLazy] },
    );
    const trigger = screen.getByRole('combobox', { name: 'Fruit' });
    expect(trigger).toHaveTextContent('Apple');
    expect(document.querySelector('[data-slot="select-item"]')).toBeNull();
    await user.click(trigger);
    await settle();
    expect(screen.getByRole('option', { name: 'Apple' })).toHaveAttribute('aria-selected', 'true');
  });

  describe('with Signal Forms', () => {
    it('follows the form, and the form follows it', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(SignalFormHost);
      const host = fixture.componentInstance;
      const trigger = screen.getByRole('combobox', { name: 'Fruit' });
      await user.click(trigger);
      await settle();
      await user.click(screen.getByRole('option', { name: 'Cherry' }));
      expect(host.model().fruit).toBe('cherry');
      host.model.update((value) => ({ ...value, fruit: 'apple' }));
      await fixture.whenStable();
      expect(trigger).toHaveTextContent('Apple');
    });

    it('touches the field when focus passes over the closed select', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(SignalFormHost);
      const field = fixture.componentInstance.order.fruit;
      await user.tab();
      await user.tab();
      expect(screen.getByRole('combobox', { name: 'Fruit' })).toHaveFocus();
      expect(field().touched()).toBe(false);
      await user.tab({ shift: true });
      expect(field().touched()).toBe(true);
    });

    it('touches the field when the list closes, not while it is open', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(SignalFormHost);
      const field = fixture.componentInstance.order.fruit;
      await user.click(screen.getByRole('combobox', { name: 'Fruit' }));
      await settle();
      expect(screen.getByRole('option', { name: 'Apple' })).toHaveFocus();
      expect(field().touched()).toBe(false);
      await user.keyboard('{Escape}');
      await settle();
      expect(field().touched()).toBe(true);
    });

    it('takes the disabled state from the form', async () => {
      const { fixture } = await render(SignalFormHost);
      fixture.componentInstance.model.update((value) => ({ ...value, locked: true }));
      await fixture.whenStable();
      expect(screen.getByRole('combobox', { name: 'Fruit' })).toBeDisabled();
    });
  });

  it('lets an agent find it by name and set its value', async () => {
    await setup();
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map((entry) => `${entry.component} ${entry.label}`)).toEqual(['select Fruit']);
    expect(entries[0]!.actions).toEqual(expect.arrayContaining(['setOpen', 'setValue', 'clear']));

    const found = await agent.query({ within: 'Fruit' });
    if ('error' in found) throw new Error(found.error);
    const choices = found[0]!.items!;
    expect(choices.map((choice) => choice.label)).toEqual(['Apple', 'Banana', 'Cherry', 'Carrot']);
    const cherry = choices.find((choice) => choice.label === 'Cherry')!;

    const trigger = screen.getByRole('combobox', { name: 'Fruit' });
    const chosen = await agent.act({ steps: [{ ref: 'Fruit', action: 'setValue', args: [cherry.value] }] });
    expect(chosen.ok, chosen.error?.message).toBe(true);
    expect(trigger).toHaveTextContent('Cherry');

    const opened = await agent.act({ steps: [{ ref: 'Fruit', action: 'setOpen', args: [true] }] });
    expect(opened.ok, opened.error?.message).toBe(true);
    await settle();
    expect(screen.getByRole('option', { name: 'Cherry' })).toHaveAttribute('aria-selected', 'true');

    const cleared = await agent.act({
      steps: [
        { ref: 'Fruit', action: 'setOpen', args: [false] },
        { ref: 'Fruit', action: 'clear' },
      ],
    });
    expect(cleared.ok, cleared.error?.message).toBe(true);
    await settle();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(trigger).toHaveTextContent('Select a fruit');
  });

  it('refuses an agent that names a disabled option or one that is not in the list', async () => {
    await setup();
    const trigger = screen.getByRole('combobox', { name: 'Fruit' });
    for (const name of ['Banana', 'Durian']) {
      const result = await agent.act({ steps: [{ ref: 'Fruit', action: 'setValue', args: [name] }] });
      expect(result.ok, `${name} was accepted`).toBe(false);
      expect(trigger).toHaveTextContent('Select a fruit');
    }
  });

  it('gives an agent change to the form with source agent', async () => {
    const { fixture } = await render(SignalFormHost);
    const result = await agent.act({ steps: [{ ref: 'Fruit', action: 'setValue', args: ['Cherry'] }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(fixture.componentInstance.model().fruit).toBe('cherry');
    expect(fixture.componentInstance.sources).toEqual(['imperative:agent']);
  });
});

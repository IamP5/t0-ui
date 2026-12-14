import { Component, signal } from '@angular/core';
import { FormField, disabled, form } from '@angular/forms/signals';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { settle } from '@ui-sdk/core/testing';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { PopupLazy } from '@/lib/popup';
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxHighlight,
  ComboboxInput,
  ComboboxInputGroup,
  ComboboxItem,
  ComboboxList,
  ComboboxSeparator,
  ComboboxTrigger,
  ComboboxValue,
} from './combobox';

const imports = [
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxGroup,
  ComboboxGroupLabel,
  ComboboxHighlight,
  ComboboxInput,
  ComboboxInputGroup,
  ComboboxItem,
  ComboboxList,
  ComboboxSeparator,
  ComboboxTrigger,
  ComboboxValue,
];

const list = `
  <div t0ComboboxEmpty>No items found.</div>
  <div t0ComboboxList>
    <div t0ComboboxGroup>
      <div t0ComboboxGroupLabel>Fruits</div>
      <div t0ComboboxItem value="apple">Apple</div>
      <div t0ComboboxItem value="banana" disabled>Banana</div>
      <div t0ComboboxItem value="cherry">Cherry</div>
    </div>
    <div t0ComboboxSeparator></div>
    <div t0ComboboxGroup>
      <div t0ComboboxGroupLabel>Vegetables</div>
      <div t0ComboboxItem value="carrot">Carrot</div>
    </div>
  </div>`;

const fruitCombobox = ({ root = '', group = '', content = '' } = {}) => `
  <ng-container t0Combobox ${root}>
    <div t0ComboboxInputGroup ${group}>
      <input t0ComboboxInput aria-label="Fruit" placeholder="Select a fruit" />
    </div>
    <div t0ComboboxContent ${content}>${list}</div>
  </ng-container>`;

const setup = async (options?: Parameters<typeof fruitCombobox>[0]) => {
  const user = userEvent.setup();
  await render(fruitCombobox(options), { imports });
  return { user, input: screen.getByRole<HTMLInputElement>('combobox', { name: 'Fruit' }) };
};

const content = () => document.querySelector<HTMLElement>('[data-slot="combobox-content"]')!;
const options = () => screen.queryAllByRole('option').map((option) => option.textContent?.trim());

@Component({
  imports: [Combobox, ComboboxContent, ComboboxInput, ComboboxInputGroup, ComboboxItem, ComboboxList, FormField],
  template: `
    <button>Before</button>
    <ng-container t0Combobox [formField]="order.fruit" (beforeValueChange)="sources.push($event.reason + ':' + $event.source)">
      <div t0ComboboxInputGroup><input t0ComboboxInput aria-label="Fruit" /></div>
      <div t0ComboboxContent>
        <div t0ComboboxList>
          <div t0ComboboxItem value="apple">Apple</div>
          <div t0ComboboxItem value="cherry">Cherry</div>
        </div>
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

@Component({
  imports: [Combobox, ComboboxChip, ComboboxChips, ComboboxChipsInput, ComboboxContent, ComboboxItem, ComboboxList],
  template: `
    <ng-container t0Combobox multiple [(value)]="fruits">
      <div t0ComboboxChips #anchor>
        @for (fruit of fruits(); track fruit) {
          <span t0ComboboxChip [value]="fruit" [showRemove]="fruit !== 'cherry'">{{ fruit }}</span>
        }
        <input t0ComboboxChipsInput aria-label="Fruits" />
      </div>
      <div t0ComboboxContent [anchor]="anchor">
        <div t0ComboboxList>
          <div t0ComboboxItem value="apple">Apple</div>
          <div t0ComboboxItem value="cherry">Cherry</div>
          <div t0ComboboxItem value="carrot">Carrot</div>
        </div>
      </div>
    </ng-container>
  `,
})
class ChipsHost {
  readonly fruits = signal<string[]>(['apple', 'cherry']);
}

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

describe('Combobox', () => {
  it('renders a named combobox input in an input group, with its list closed', async () => {
    const { input } = await setup();
    expect(input).toHaveAttribute('placeholder', 'Select a fruit');
    expect(input).toHaveAttribute('aria-expanded', 'false');
    expect(input).not.toHaveAttribute('autofocus');
    expect(input.closest('[data-slot="input-group"]')).toHaveClass('w-auto');
    const trigger = screen.getByRole('button', { name: 'Show options' });
    expect(trigger).toHaveAttribute('data-slot', 'combobox-trigger');
    expect(trigger.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(document.querySelector('[data-slot="combobox-clear"]')).toBeNull();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('writes no mark of the highlight in a list without one', async () => {
    const { user, input } = await setup();
    await user.click(input);
    await user.keyboard('{ArrowDown}{ArrowDown}');
    await settle();
    expect(document.querySelector('[data-slot="combobox-item"][data-highlighted]')).not.toBeNull();
    expect(document.querySelector('[data-highlight], [data-highlight-target], [data-slot="combobox-highlight-item"]')).toBeNull();
  });

  it('puts its highlight behind the highlighted item while focus stays in the input', async () => {
    const user = userEvent.setup();
    await render(
      `<ng-container t0Combobox [autoHighlight]="true">
        <div t0ComboboxInputGroup><input t0ComboboxInput aria-label="Fruit" /></div>
        <div t0ComboboxContent>
          <div t0ComboboxList>
            <span t0ComboboxHighlight class="bg-primary"></span>
            <div t0ComboboxItem value="apple">Apple</div>
            <div t0ComboboxItem value="apricot" disabled>Apricot</div>
            <div t0ComboboxItem value="avocado">Avocado</div>
          </div>
        </div>
      </ng-container>`,
      { imports },
    );
    const input = screen.getByRole('combobox', { name: 'Fruit' });
    const targets = () => [...document.querySelectorAll('[data-highlight-target]')].map((row) => row.textContent!.trim());
    const fill = document.querySelector('[data-slot="combobox-highlight-item"]')!;
    expect(fill).toHaveAttribute('aria-hidden', 'true');
    expect(fill).toHaveClass('bg-primary');
    expect(fill).not.toHaveClass('bg-accent');
    await user.type(input, 'a');
    await settle();
    expect(targets()).toEqual(['Apple']);
    await user.keyboard('{ArrowDown}');
    await settle();
    expect(targets()).toEqual(['Avocado']);
    expect(input).toHaveFocus();
    await user.type(input, 'zz');
    await settle();
    expect(targets()).toEqual([]);
  });

  it('opens from the trigger button and lists the options in named groups', async () => {
    const { user, input } = await setup();
    await user.click(screen.getByRole('button', { name: 'Show options' }));
    await settle();
    expect(input).toHaveAttribute('aria-expanded', 'true');
    expect(options()).toEqual(['Apple', 'Banana', 'Cherry', 'Carrot']);
    expect(screen.getByRole('group', { name: 'Fruits' })).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Banana' })).toHaveAttribute('aria-disabled', 'true');
  });

  it('filters the options as the user types', async () => {
    const { user, input } = await setup();
    await user.click(input);
    await user.keyboard('ch');
    await settle();
    expect(input).toHaveAttribute('aria-expanded', 'true');
    expect(options()).toEqual(['Cherry']);
  });

  // The row for ComboboxEmpty in combobox.meta.json rests on this.
  it('marks the empty part itself with `data-empty`, and never the content, when nothing matches', async () => {
    const { user, input } = await setup();
    const empty = document.querySelector('[data-slot="combobox-empty"]')!;
    await user.click(input);
    await user.keyboard('ch');
    await settle();
    expect(empty).not.toHaveAttribute('data-empty');
    expect(empty).toHaveClass('hidden', 'data-empty:flex');
    await user.keyboard('zz');
    await settle();
    expect(options()).toEqual([]);
    expect(empty).toHaveAttribute('data-empty');
    expect(empty).toHaveTextContent('No items found.');
    expect(content()).not.toHaveAttribute('data-empty');
    expect(document.querySelector('[data-slot="combobox-list"]')).not.toHaveAttribute('data-empty');
  });

  it('chooses an option with a click, shows its label in the input and marks it', async () => {
    const { user, input } = await setup();
    await user.click(input);
    await settle();
    await user.click(screen.getByRole('option', { name: 'Cherry' }));
    await settle();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(input).toHaveValue('Cherry');

    await user.click(screen.getByRole('button', { name: 'Show options' }));
    await settle();
    const cherry = screen.getByRole('option', { name: 'Cherry' });
    expect(cherry).toHaveAttribute('aria-selected', 'true');
    expect(cherry.querySelector('[data-slot="combobox-item-indicator"] svg')).toBeInTheDocument();
    expect(screen.getByRole('option', { name: 'Apple' }).querySelector('[data-slot="combobox-item-indicator"]')).toBeNull();
  });

  it('works from the keyboard: ArrowDown opens, arrows skip the disabled option, Enter chooses', async () => {
    const { user, input } = await setup();
    input.focus();
    await user.keyboard('{ArrowDown}');
    await settle();
    expect(input).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('option', { name: 'Apple' })).toHaveAttribute('data-highlighted');
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('option', { name: 'Cherry' })).toHaveAttribute('data-highlighted');
    expect(input).toHaveFocus();
    await user.keyboard('{Enter}');
    await settle();
    expect(input).toHaveValue('Cherry');
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('closes with Escape without choosing, and keeps focus on the input', async () => {
    const { user, input } = await setup();
    input.focus();
    await user.keyboard('{ArrowDown}{ArrowDown}{Escape}');
    await settle();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(input).toHaveValue('');
    expect(input).toHaveFocus();
  });

  it('shows a default value and cannot be opened while disabled', async () => {
    const { user, input } = await setup({ root: 'defaultValue="cherry" disabled' });
    expect(input).toHaveValue('Cherry');
    expect(input).toBeDisabled();
    await user.click(screen.getByRole('button', { name: 'Show options' }));
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
  });

  it('draws a clear button only while there is a value, and can leave the trigger out', async () => {
    const { user, input } = await setup({ root: 'defaultValue="cherry"', group: 'showClear [showTrigger]="false"' });
    expect(screen.queryByRole('button', { name: 'Show options' })).not.toBeInTheDocument();
    const clear = screen.getByRole('button', { name: 'Clear' });
    expect(clear).toHaveAttribute('data-slot', 'combobox-clear');
    await user.click(clear);
    await settle();
    expect(input).toHaveValue('');
    // ui-sdk keeps the button in the page and hides it, which the trigger's classes rely on.
    expect(clear).toHaveAttribute('hidden');
    expect(screen.queryByRole('button', { name: 'Clear' })).not.toBeInTheDocument();
  });

  it('lets a user class win on the group, the input and the content', async () => {
    const user = userEvent.setup();
    await render(
      `<ng-container t0Combobox>
        <div t0ComboboxInputGroup class="w-64"><input t0ComboboxInput aria-label="Fruit" class="h-10" /></div>
        <div t0ComboboxContent class="max-h-40">${list}</div>
      </ng-container>`,
      { imports },
    );
    const input = screen.getByRole('combobox', { name: 'Fruit' });
    expect(input).toHaveClass('h-10');
    expect(input).not.toHaveClass('h-8');
    expect(input.closest('[data-slot="input-group"]')).toHaveClass('w-64');
    expect(input.closest('[data-slot="input-group"]')).not.toHaveClass('w-auto');
    await user.click(input);
    await settle();
    expect(content()).toHaveClass('max-h-40');
    expect(content()).not.toHaveClass('max-h-72');
    expect(content()).not.toHaveAttribute('data-chips', 'true');
  });

  it('shows each chosen value as a chip with a Remove button, and anchors the list to the chips', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(ChipsHost);
    const chips = [...document.querySelectorAll('[data-slot="combobox-chip"]')];
    expect(chips.map((chip) => chip.textContent?.trim())).toEqual(['apple', 'cherry']);
    // `showRemove` false leaves the button out.
    expect(chips[1]!.querySelector('button')).toBeNull();
    const remove = chips[0]!.querySelector('button')!;
    expect(remove).toHaveAccessibleName('Remove');
    expect(remove).toHaveAttribute('data-slot', 'combobox-chip-remove');

    await user.click(screen.getByRole('combobox', { name: 'Fruits' }));
    await settle();
    expect(content()).toHaveAttribute('data-chips', 'true');
    await user.click(screen.getByRole('option', { name: 'Carrot' }));
    await settle();
    expect(fixture.componentInstance.fruits()).toEqual(['apple', 'cherry', 'carrot']);

    await user.click(document.querySelector('[data-slot="combobox-chip-remove"]')!);
    await settle();
    expect(fixture.componentInstance.fruits()).toEqual(['cherry', 'carrot']);
  });

  it('gives a trigger no button styles without a variant', async () => {
    await render(
      `<ng-container t0Combobox>
        <button t0ComboboxTrigger aria-label="Fruit"></button>
        <div t0ComboboxContent>${list}</div>
      </ng-container>`,
      { imports },
    );
    const trigger = screen.getByRole('button', { name: 'Fruit' });
    expect(trigger).not.toHaveAttribute('data-variant');
    expect(trigger).not.toHaveClass('inline-flex');
  });

  // The wiring is the one ui-sdk's combobox.md gives for an input inside the popup, less the
  // `autofocus` that the part writes.
  it('opens from a button trigger that shows the value, with the input inside the list', async () => {
    const user = userEvent.setup();
    await render(
      `<ng-container t0Combobox defaultValue="cherry" (openChangeComplete)="!$event && trigger.element.focus()">
        <button t0ComboboxTrigger variant="outline" aria-label="Fruit" #trigger="t0ComboboxTrigger"><span t0ComboboxValue></span></button>
        <div t0ComboboxContent [anchor]="trigger.element">
          <div t0ComboboxInputGroup [showTrigger]="false"><input t0ComboboxInput aria-label="Search fruits" /></div>
          ${list}
        </div>
      </ng-container>`,
      { imports },
    );
    const trigger = screen.getByRole('button', { name: 'Fruit' });
    expect(trigger).toHaveTextContent('Cherry');
    expect(trigger).toHaveAttribute('data-variant', 'outline');
    expect(trigger).toHaveClass('border-border');
    expect(trigger.querySelector('svg.lucide-chevron-down')).toHaveClass('size-4', 'text-muted-foreground');
    await user.click(trigger);
    await settle();
    // The browser moves focus to the `autofocus` input when it shows the popover. jsdom has no
    // popover, so verification/layout/combobox.test.ts asserts the focus in Chromium.
    expect(screen.getByRole('combobox', { name: 'Search fruits' })).toHaveAttribute('autofocus');
    expect(screen.getByRole('combobox', { name: 'Search fruits' })).toHaveAttribute('aria-expanded', 'true');
    expect(content()).toHaveAttribute('data-chips', 'true');
    expect(screen.getByRole('option', { name: 'Cherry' })).toHaveAttribute('aria-selected', 'true');
    await user.click(screen.getByRole('option', { name: 'Apple' }));
    await settle();
    expect(trigger).toHaveTextContent('Apple');
    expect(trigger).toHaveFocus();
  });

  it('is named by the label of its field and reads as invalid inside an invalid field', async () => {
    await render(
      `<div t0Field [invalid]="true">
        <label t0FieldLabel>Fruit</label>
        <ng-container t0Combobox>
          <div t0ComboboxInputGroup><input t0ComboboxInput /></div>
          <div t0ComboboxContent><div t0ComboboxList><div t0ComboboxItem value="apple">Apple</div></div></div>
        </ng-container>
      </div>`,
      { imports: [...imports, Field, FieldLabel] },
    );
    expect(screen.getByRole('combobox', { name: 'Fruit' })).toHaveAttribute('aria-invalid', 'true');
  });

  describe('with lazy content', () => {
    const lazy = `
      <ng-container t0Combobox>
        <div t0ComboboxInputGroup><input t0ComboboxInput aria-label="Fruit" /></div>
        <div t0ComboboxContent>
          <ng-container *t0PopupLazy>
            <div t0ComboboxList>
              <div t0ComboboxItem value="apple">Apple</div>
              <div t0ComboboxItem value="cherry">Cherry</div>
            </div>
          </ng-container>
        </div>
      </ng-container>`;

    // A ui-sdk behaviour other popups share, pinned here and not fixed: until the first open the
    // content is hidden by the `hidden` attribute alone, with no `popover` attribute.
    it('has `hidden` and no `popover` attribute on the content before the first open', async () => {
      await render(lazy, { imports: [...imports, PopupLazy] });
      expect(document.querySelector('[data-slot="combobox-item"]')).toBeNull();
      expect(content()).toHaveAttribute('hidden');
      expect(content()).not.toHaveAttribute('popover');
    });

    // Other popups lose the first ArrowDown under `*t0PopupLazy`. The combobox does not: its input
    // keeps focus, so the key that opens the list also highlights the first option.
    it('renders the options on the first open, and ArrowDown both opens and highlights', async () => {
      const user = userEvent.setup();
      await render(lazy, { imports: [...imports, PopupLazy] });
      screen.getByRole('combobox', { name: 'Fruit' }).focus();
      await user.keyboard('{ArrowDown}');
      await settle();
      expect(content()).not.toHaveAttribute('hidden');
      expect(screen.getByRole('option', { name: 'Apple' })).toHaveAttribute('data-highlighted');
    });
  });

  describe('with Signal Forms', () => {
    it('follows the form, and the form follows it', async () => {
      const user = userEvent.setup();
      const { fixture } = await render(SignalFormHost);
      const host = fixture.componentInstance;
      const input = screen.getByRole('combobox', { name: 'Fruit' });
      await user.click(input);
      await settle();
      await user.click(screen.getByRole('option', { name: 'Cherry' }));
      expect(host.model().fruit).toBe('cherry');
      host.model.update((value) => ({ ...value, fruit: 'apple' }));
      await fixture.whenStable();
      expect(input).toHaveValue('Apple');
    });

    it('touches the field when focus leaves the input', async () => {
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

    it('takes the disabled state from the form', async () => {
      const { fixture } = await render(SignalFormHost);
      fixture.componentInstance.model.update((value) => ({ ...value, locked: true }));
      await fixture.whenStable();
      expect(screen.getByRole('combobox', { name: 'Fruit' })).toBeDisabled();
    });
  });

  it('lets an agent find it by name, set its value, type a query and clear it', async () => {
    const { input } = await setup();
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map((entry) => `${entry.component} ${entry.label}`)).toEqual(['combobox Fruit']);
    expect(entries[0]!.actions).toEqual(expect.arrayContaining(['setOpen', 'setValue', 'clear', 'setQuery']));

    const found = await agent.query({ within: 'Fruit' });
    if ('error' in found) throw new Error(found.error);
    const choices = found[0]!.items!;
    expect(choices.map((choice) => choice.label)).toEqual(['Apple', 'Banana', 'Cherry', 'Carrot']);
    const cherry = choices.find((choice) => choice.label === 'Cherry')!;

    const chosen = await agent.act({ steps: [{ ref: 'Fruit', action: 'setValue', args: [cherry.value] }] });
    expect(chosen.ok, chosen.error?.message).toBe(true);
    expect(input).toHaveValue('Cherry');

    const opened = await agent.act({ steps: [{ ref: 'Fruit', action: 'setOpen', args: [true] }] });
    expect(opened.ok, opened.error?.message).toBe(true);
    await settle();
    expect(screen.getByRole('option', { name: 'Cherry' })).toHaveAttribute('aria-selected', 'true');

    const typed = await agent.act({ steps: [{ ref: 'Fruit', action: 'setQuery', args: ['car'] }] });
    expect(typed.ok, typed.error?.message).toBe(true);
    await settle();
    expect(input).toHaveValue('car');
    expect(options()).toEqual(['Carrot']);

    const cleared = await agent.act({
      steps: [
        { ref: 'Fruit', action: 'setOpen', args: [false] },
        { ref: 'Fruit', action: 'clear' },
      ],
    });
    expect(cleared.ok, cleared.error?.message).toBe(true);
    await settle();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(input).toHaveValue('');
  });

  it('refuses an agent that names a disabled option or one that is not in the list', async () => {
    const { input } = await setup();
    for (const name of ['Banana', 'Durian']) {
      const result = await agent.act({ steps: [{ ref: 'Fruit', action: 'setValue', args: [name] }] });
      expect(result.ok, `${name} was accepted`).toBe(false);
      expect(input).toHaveValue('');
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

import { Component, signal } from '@angular/core';
import { FormField, disabled, form } from '@angular/forms/signals';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { createTriggerMenuController, type TriggerDefinition, type TriggerMenuSelect } from '@ui-sdk/angular/trigger-menu';
import { settle } from '@ui-sdk/core/testing';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { Textarea } from '@/components/ui/textarea/textarea';
import { PopupLazy } from '@/lib/popup';
import {
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuEmpty,
  TriggerMenuGroup,
  TriggerMenuGroupLabel,
  TriggerMenuHighlight,
  TriggerMenuHint,
  TriggerMenuInput,
  TriggerMenuItem,
  TriggerMenuItemIcon,
  TriggerMenuList,
  TriggerMenuLoading,
  TriggerMenuSeparator,
  TriggerMenuStatus,
} from './mention-input';
import { PAGE_TEXT } from '../../../testing/announcers';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();
const entries = () => agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));

const imports = [
  Field,
  FieldLabel,
  Input,
  PopupLazy,
  Textarea,
  TriggerMenu,
  TriggerMenuContent,
  TriggerMenuEmpty,
  TriggerMenuGroup,
  TriggerMenuGroupLabel,
  TriggerMenuHighlight,
  TriggerMenuHint,
  TriggerMenuInput,
  TriggerMenuItem,
  TriggerMenuItemIcon,
  TriggerMenuList,
  TriggerMenuLoading,
  TriggerMenuSeparator,
  TriggerMenuStatus,
];
const people: TriggerDefinition[] = [
  {
    char: '@',
    items: [
      { value: 'hollis', label: 'Hollis Grant', keywords: ['design'] },
      { value: 'ines', label: 'Inès Moreau' },
      { value: 'kofi', label: 'Kofi Mensah' },
    ],
  },
];
const FIELD = '<textarea t0Textarea t0TriggerMenuInput aria-label="Comment"></textarea>';
const LIST = '<div t0TriggerMenuList></div>';

/**
 * Presses keys, one argument after the other. ui-sdk opens the list by itself only for an input event
 * that is trusted, which jsdom has none of. So Ctrl+Space, which opens it for the trigger at the caret,
 * follows keys that end in one. verification/motion/mention-input.test.ts types in a real browser.
 */
const typing = (user: ReturnType<typeof userEvent.setup>) => async (...keys: string[]) => {
  for (const key of keys) {
    await user.keyboard(key);
    if (/[@#/]$/.test(key)) await user.keyboard('{Control>} {/Control}');
    await settle();
  }
};

/** Draws a menu with `inside` as its content, and puts focus in its field. */
const open = async (inside = LIST, { triggers = people, root = '', field = FIELD, ...properties }: Record<string, unknown> = {}) => {
  const user = userEvent.setup();
  const view = await render(
    `<ng-container t0TriggerMenu [triggers]="triggers" ${root}>${field}<div t0TriggerMenuStatus></div><div t0TriggerMenuContent>${inside}</div></ng-container><button>After</button>`,
    { imports, componentProperties: { triggers, ...properties } },
  );
  const text = view.container.querySelector<HTMLTextAreaElement>('textarea, input')!;
  await user.click(text);
  return { type: typing(user), user, text, ...view };
};
const content = () => document.querySelector<HTMLElement>('[data-slot="trigger-menu-content"]')!;
const isOpen = () => content()?.hasAttribute('data-open') ?? false;
const options = () => screen.queryAllByRole('option').map((option) => option.textContent!.trim());
const highlighted = () => document.querySelector('[role="option"][data-highlighted]')?.textContent?.trim();

describe('TriggerMenu', () => {
  it('opens at the trigger with the items of it, and keeps the focus in the field', async () => {
    const { type, text } = await open();
    expect(isOpen()).toBe(false);
    await type('Ask @');
    expect(isOpen()).toBe(true);
    expect(options()).toEqual(['Hollis Grant', 'Inès Moreau', 'Kofi Mensah']);
    expect(text).toHaveFocus();
    expect(screen.getByRole('textbox', { name: 'Comment' })).toHaveAttribute('aria-controls', screen.getByRole('listbox').id);
    // The first row is highlighted at once, and named to a screen reader once an arrow key moved there.
    expect(text).not.toHaveAttribute('aria-activedescendant');
    await type('{ArrowDown}');
    expect(text).toHaveAttribute('aria-activedescendant', screen.getByRole('option', { name: 'Inès Moreau' }).id);
  });

  it('filters by what is typed, and writes the chosen label with a space', async () => {
    const { type, text } = await open();
    await type('Ask @', 'kof');
    expect(options()).toEqual(['Kofi Mensah']);
    await type('{Enter}', 'today');
    expect(text).toHaveValue('Ask @Kofi Mensah today');
    expect(isOpen()).toBe(false);
  });

  it('finds a row by its keywords', async () => {
    const { type } = await open();
    await type('@', 'desi');
    expect(options()).toEqual(['Hollis Grant']);
  });

  it('moves with the arrow keys, wraps, and chooses with a press of the pointer', async () => {
    const { type, user, text } = await open();
    await type('@');
    expect(highlighted()).toBe('Hollis Grant');
    await type('{ArrowUp}');
    expect(highlighted()).toBe('Kofi Mensah');
    await user.click(screen.getByRole('option', { name: 'Inès Moreau' }));
    expect(text).toHaveValue('@Inès Moreau ');
    expect(text).toHaveFocus();
  });

  it('closes on Escape, keeps the text, and opens again with Ctrl+Space', async () => {
    const { type, text } = await open();
    await type('@', 'k', '{Escape}');
    expect(isOpen()).toBe(false);
    expect(text).toHaveValue('@k');
    await type('{Control>} {/Control}');
    expect(isOpen()).toBe(true);
  });

  it('leaves the trigger in the middle of a word alone', async () => {
    const { type } = await open();
    await type('ada@', 'example');
    expect(isOpen()).toBe(false);
  });

  it('says how many suggestions there are, out of sight', async () => {
    const { type, container } = await open();
    const status = container.querySelector('[data-slot="trigger-menu-status"]')!;
    expect(status).toHaveClass('sr-only');
    expect(status).toHaveAttribute('role', 'status');
    await type('@');
    await vi.waitFor(() => expect(status.textContent).toMatch(/3/));
  });

  it('emits what was chosen', async () => {
    const chosen: TriggerMenuSelect<string>[] = [];
    const { type } = await open(LIST, { root: '(itemSelect)="chosen.push($event)"', chosen });
    await type('@', '{Enter}');
    expect(chosen.map(({ value, trigger }) => [value, trigger])).toEqual([['hollis', '@']]);
  });

  // The recipe of the docs page for a field that sends on Enter, as it is written there.
  const sends = (properties: Record<string, unknown>) =>
    open(`<div t0TriggerMenuEmpty #empty="t0TriggerMenuEmpty">Nothing found</div>${LIST}`, {
      triggers: [...people, { char: '/', items: [{ value: 'remind', label: 'remind', arguments: [{ name: 'text', hint: '<what>', required: true }] }] }],
      root: '[(open)]="suggesting" (itemSelect)="chosen.push($event)"',
      field: `<textarea t0Textarea t0TriggerMenuInput [submitShortcut]="(suggesting() && !empty.state().empty) || status.state().argument ? undefined : 'enter'" (submit)="send()" aria-label="Comment"></textarea>
        <div t0TriggerMenuStatus #status="t0TriggerMenuStatus"></div>`,
      ...properties,
    });

  it('keeps Enter for a list with a row to choose, and sends while the list says that nothing was found', async () => {
    const send = vi.fn();
    const suggesting = signal(false);
    const { type, text } = await sends({ suggesting, chosen: [], send });
    await type('@', 'kof', '{Enter}');
    expect(text.value).toBe('@Kofi Mensah ');
    expect(send).not.toHaveBeenCalled();
    // The list stays open to say so, and has no row that Enter could choose.
    await type('@', 'zz');
    expect(suggesting()).toBe(true);
    expect(options()).toEqual([]);
    expect(within(content()).getByText('Nothing found')).toBeVisible();
    await type('{Enter}');
    expect(send).toHaveBeenCalledOnce();
    // The app owns `open` here. Left open, ui-sdk asks the page that is taken down to close it, and reports no answer.
    await type('{Escape}');
    expect(suggesting()).toBe(false);
  });

  // An argument without items has no list, so only the second part of the recipe holds Enter back.
  it('keeps Enter for an argument that has no list, in a field that sends on Enter', async () => {
    const send = vi.fn();
    const suggesting = signal(false);
    const chosen: TriggerMenuSelect<string>[] = [];
    const { type } = await sends({ suggesting, chosen, send });
    await type('/', '{Enter}', 'call Wren');
    expect(suggesting()).toBe(false);
    expect(isOpen()).toBe(false);
    expect(chosen).toEqual([]);
    await type('{Enter}');
    expect(send).not.toHaveBeenCalled();
    expect(chosen.at(-1)).toMatchObject({ value: 'remind', arguments: { text: 'call Wren' } });
    // The argument is written, so the next Enter sends.
    await type('{Enter}');
    expect(send).toHaveBeenCalledOnce();
  });

  it('is a combobox with an input', async () => {
    const { type } = await open(LIST, { field: '<input t0Input t0TriggerMenuInput aria-label="Title" />' });
    const field = screen.getByRole('combobox', { name: 'Title' });
    expect(field).toHaveAttribute('aria-expanded', 'false');
    await type('@');
    expect(field).toHaveAttribute('aria-expanded', 'true');
  });

  it('opens from a controller', async () => {
    const controller = createTriggerMenuController();
    const { text } = await open(LIST, { root: '[controller]="controller"', controller });
    void controller.open({ trigger: '@' });
    await vi.waitFor(() => expect(isOpen()).toBe(true));
    expect(text).toHaveValue('@');
  });
});

describe('TriggerMenuList', () => {
  it('draws strings, groups and lines of the data, and a row that cannot be chosen', async () => {
    const triggers: TriggerDefinition[] = [
      {
        char: '#',
        items: [
          { type: 'group', label: 'Teams', items: ['design', { value: 'legal', label: 'legal', disabled: true }] },
          { type: 'separator' },
          'support',
        ],
      },
    ];
    const { type, user, text } = await open(LIST, { triggers });
    await type('#');
    expect(options()).toEqual(['design', 'legal', 'support']);
    const group = screen.getByRole('group', { name: 'Teams' });
    expect(within(group).getAllByRole('option')).toHaveLength(2);
    expect(document.querySelectorAll('[data-slot="trigger-menu-separator"]')).toHaveLength(1);
    expect(screen.getByRole('option', { name: 'legal' })).toHaveAttribute('aria-disabled', 'true');
    await user.click(screen.getByRole('option', { name: 'legal' }));
    expect(text).toHaveValue('#');
    await type('sup');
    expect(options()).toEqual(['support']);
    expect(document.querySelector('[data-slot="trigger-menu-separator"]')).toBeNull();
  });

  it('takes numbers as values, beside groups and lines', async () => {
    const error = vi.spyOn(console, 'error');
    const warn = vi.spyOn(console, 'warn');
    const triggers: TriggerDefinition[] = [
      {
        char: '#',
        items: [
          { type: 'group', label: 'Open', items: [{ value: 7, label: 'first' }] },
          { type: 'separator' },
          { value: 0, label: 'zero' },
          { value: 1, label: 'one' },
        ],
      },
    ] as TriggerDefinition[];
    const chosen: TriggerMenuSelect<unknown>[] = [];
    const { type } = await open(LIST, { triggers, root: '(itemSelect)="chosen.push($event)"', chosen });
    await type('#');
    expect(options()).toEqual(['first', 'zero', 'one']);
    await type('one', '{Enter}');
    expect(chosen[0]!.value).toBe(1);
    expect([...error.mock.calls, ...warn.mock.calls].flat().join()).not.toContain('NG0955');
  });

  it('draws the rows written in it in place of the data', async () => {
    const { type, text } = await open(
      `<div t0TriggerMenuList>
        <div t0TriggerMenuGroup><div t0TriggerMenuGroupLabel>People</div>
          <div t0TriggerMenuItem value="kofi" label="Kofi Mensah"><span t0TriggerMenuItemIcon>KM</span>Kofi Mensah</div>
        </div>
        <div t0TriggerMenuSeparator></div>
        <div t0TriggerMenuItem value="all" label="everyone">Everyone</div>
      </div>`,
      { triggers: [{ char: '@' }] },
    );
    await type('@');
    expect(screen.getByRole('group', { name: 'People' })).toBeInTheDocument();
    expect(screen.getAllByRole('option')).toHaveLength(2);
    await type('ever');
    expect(screen.getAllByRole('option').map((option) => option.textContent)).toEqual(['Everyone']);
    await type('{Enter}');
    expect(text).toHaveValue('@everyone ');
  });

  it('gives its state to a template', async () => {
    const { type } = await open(
      `<div t0TriggerMenuList #list="t0TriggerMenuList">
        @for (item of list.state().items; track $index) { <div t0TriggerMenuItem [value]="item.value" [label]="item.label">{{ item.label }}!</div> }
      </div>`,
    );
    await type('@', 'ho');
    expect(options()).toEqual(['Hollis Grant!']);
  });

  it('opens with rows that are made when it opens', async () => {
    const { type } = await open(
      `<ng-container *t0PopupLazy><div t0TriggerMenuList><div t0TriggerMenuItem value="kofi" id="lazy">Kofi Mensah</div></div></ng-container>`,
      { triggers: [{ char: '@' }] },
    );
    expect(document.getElementById('lazy')).toBeNull();
    await type('@');
    await vi.waitFor(() => expect(options()).toEqual(['Kofi Mensah']));
    await type('zz');
    expect(isOpen()).toBe(false);
  });
});

describe('TriggerMenuEmpty', () => {
  it('keeps the list open with its text when nothing matches', async () => {
    const { type } = await open(`<div t0TriggerMenuEmpty>No one found</div>${LIST}`);
    await type('@', 'zz');
    expect(isOpen()).toBe(true);
    expect(screen.getByText('No one found')).toHaveAttribute('data-empty');
    await type('{Backspace}', '{Backspace}');
    expect(screen.queryByText('No one found', PAGE_TEXT)).toBeNull();
  });

  // The demo of the docs page changes its text by this state.
  it('can say that the items did not load', async () => {
    const triggers = [{ char: '#', items: () => Promise.reject(new Error('offline')) }];
    const { type } = await open(
      `<div t0TriggerMenuStatus #menu="t0TriggerMenuStatus"></div>
      <div t0TriggerMenuEmpty>{{ menu.state().status === 'error' ? 'Channels did not load' : 'Nothing found' }}</div>${LIST}`,
      { triggers },
    );
    await type('#');
    await vi.waitFor(() => expect(screen.getByText('Channels did not load')).toHaveAttribute('data-empty'));
  });
});

describe('TriggerMenuLoading', () => {
  it('shows its text while the first items load, and the empty text when none come', async () => {
    let finish: (items: string[]) => void = () => {};
    const triggers = [{ char: '#', items: () => new Promise<string[]>((resolve) => (finish = resolve)) }];
    const { type } = await open(`<div t0TriggerMenuLoading>Loading</div><div t0TriggerMenuEmpty>Nothing</div>${LIST}`, { triggers });
    const loading = document.querySelector('[data-slot="trigger-menu-loading"]');
    expect(loading).not.toHaveAttribute('data-empty');
    await type('#');
    expect(isOpen()).toBe(true);
    expect(loading).toHaveAttribute('data-empty');
    expect(screen.queryByText('Nothing', PAGE_TEXT)).toBeNull();
    // ui-sdk asks for the items once typing pauses.
    await vi.waitFor(() => {
      finish([]);
      expect(loading).not.toHaveAttribute('data-empty');
    });
    expect(screen.getByText('Nothing')).toBeInTheDocument();
  });
});

describe('TriggerMenuHint', () => {
  it('names the arguments of a command that are missing', async () => {
    const triggers = [
      { char: '/', items: [{ value: 'status', label: 'status', arguments: [{ name: 'status', hint: '<status>', required: true, items: ['busy'] }] }] },
    ];
    const { type, text } = await open(LIST, { triggers, field: `${FIELD}<span t0TriggerMenuHint></span>` });
    await type('/', '{Enter}');
    expect(text).toHaveValue('/status ');
    await vi.waitFor(() => expect(document.querySelector('[data-slot="trigger-menu-hint"]')).toHaveTextContent('<status>'));
    expect(document.querySelector('[data-slot="trigger-menu-hint"]')).toHaveAttribute('aria-hidden', 'true');
  });
});

describe('TriggerMenuHighlight', () => {
  it('marks the highlighted row, and follows it', async () => {
    const { type } = await open(`<span t0TriggerMenuHighlight></span>${LIST}`);
    await type('@');
    await vi.waitFor(() => expect(document.querySelector('[data-highlight-target]')).toHaveTextContent('Hollis Grant'));
    await type('{ArrowDown}');
    await vi.waitFor(() => expect(document.querySelector('[data-highlight-target]')).toHaveTextContent('Inès Moreau'));
    expect(document.querySelectorAll('[data-highlight-target]')).toHaveLength(1);
  });
});

describe('the parts', () => {
  it('keep the hooks of the menu color, and write no `align` attribute', async () => {
    const { type } = await open();
    await type('@');
    expect(content()).toHaveClass('cn-menu-target', 'cn-menu-translucent');
    expect(content()).not.toHaveAttribute('align');
  });

  it('let a user class win', async () => {
    const user = userEvent.setup();
    const type = typing(user);
    const { container } = await render(
      `<ng-container t0TriggerMenu [triggers]="[{ char: '@' }]">
        <textarea t0Textarea t0TriggerMenuInput aria-label="Comment"></textarea>
        <span t0TriggerMenuHint class="text-primary"></span>
        <div t0TriggerMenuStatus class="not-sr-only"></div>
        <div t0TriggerMenuContent class="w-96">
          <span t0TriggerMenuHighlight class="bg-primary"></span>
          <div t0TriggerMenuEmpty class="py-9"></div>
          <div t0TriggerMenuList class="p-9">
            <div t0TriggerMenuGroup><div t0TriggerMenuGroupLabel class="px-9">People</div>
              <div t0TriggerMenuItem value="a" class="px-9"><span t0TriggerMenuItemIcon class="shrink">A</span>Ada</div></div>
            <div t0TriggerMenuSeparator class="h-2"></div>
            <div t0TriggerMenuItem value="b">Bob</div>
          </div>
        </div>
      </ng-container>`,
      { imports },
    );
    await user.click(container.querySelector('textarea')!);
    await type('@');
    const at = (slot: string) => document.querySelector(`[data-slot="trigger-menu-${slot}"]`)!;
    for (const [slot, wins, loses] of [
      ['content', 'w-96', 'w-64'],
      ['highlight-item', 'bg-primary', 'bg-accent'],
      ['empty', 'py-9', 'py-2'],
      ['list', 'p-9', 'p-0'],
      ['group-label', 'px-9', 'px-1.5'],
      ['item', 'px-9', 'px-1.5'],
      ['item-icon', 'shrink', 'shrink-0'],
      ['separator', 'h-2', 'h-px'],
      ['status', 'not-sr-only', 'sr-only'],
    ] as const) {
      expect(at(slot), slot).toHaveClass(wins);
      expect(at(slot), slot).not.toHaveClass(loses);
    }
  });
});

@Component({
  imports: [Field, FieldLabel, FormField, Textarea, TriggerMenu, TriggerMenuContent, TriggerMenuInput, TriggerMenuList],
  template: `
    <ng-container t0TriggerMenu [triggers]="triggers">
      <div t0Field><label t0FieldLabel>Note</label><textarea t0Textarea t0TriggerMenuInput [formField]="note.text"></textarea></div>
      <div t0TriggerMenuContent><div t0TriggerMenuList></div></div>
    </ng-container>
    <button>Next</button>
  `,
})
class SignalFormHost {
  protected readonly triggers = people;
  readonly model = signal({ text: '', locked: false });
  readonly note = form(this.model, (path) => disabled(path.text, ({ valueOf }) => valueOf(path.locked)));
}

describe('with Signal Forms and a Field', () => {
  it('is named by the label, and the form gets what a suggestion writes', async () => {
    const user = userEvent.setup();
    const type = typing(user);
    const { fixture } = await render(SignalFormHost);
    const host = fixture.componentInstance;
    await user.click(screen.getByRole('textbox', { name: 'Note' }));
    await type('@', '{Enter}');
    expect(host.model().text).toBe('@Hollis Grant ');
    expect(host.note.text().touched()).toBe(false);
    await user.tab();
    expect(host.note.text().touched()).toBe(true);
    host.model.update((value) => ({ ...value, locked: true }));
    await fixture.whenStable();
    expect(screen.getByRole('textbox', { name: 'Note' })).toBeDisabled();
  });
});

describe('the agent bridge', () => {
  it('lets an agent fill the field by its name, open the list at a trigger and choose', async () => {
    const { text } = await open();
    expect(entries().filter((entry) => entry.label === 'Comment').map((entry) => entry.component).sort()).toEqual(['textarea', 'trigger-menu']);
    const act = async (action: string, ...args: unknown[]) => {
      const result = await agent.act({ steps: [{ ref: 'Comment', action, args }] });
      expect(result.ok, result.error?.message).toBe(true);
    };
    await act('setValue', 'Ask @');
    text.setSelectionRange(5, 5);
    await act('setOpen', true);
    expect(options()).toEqual(['Hollis Grant', 'Inès Moreau', 'Kofi Mensah']);
    await act('choose', 'ines');
    expect(text).toHaveValue('Ask @Inès Moreau ');
  });
});

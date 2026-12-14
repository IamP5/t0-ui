import { TestBed } from '@angular/core/testing';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { settle } from '@ui-sdk/core/testing';
import { PopupLazy } from '@/lib/popup';
import {
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandHighlight,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
} from './command';

const imports = [
  Command,
  CommandDialog,
  CommandEmpty,
  CommandGroup,
  CommandHighlight,
  CommandInput,
  CommandItem,
  CommandList,
  CommandSeparator,
  CommandShortcut,
  PopupLazy,
];

const palette = (rootAttrs = '', inputAttrs = 'placeholder="Type a command or search..."') => `
  <div t0Command ${rootAttrs} (action)="action($event.value)">
    <div t0CommandInput ${inputAttrs}></div>
    <div t0CommandEmpty>No results found.</div>
    <div t0CommandList>
      <div t0CommandGroup heading="Suggestions">
        <div t0CommandItem value="calendar"><span>Calendar</span></div>
        <div t0CommandItem value="emoji"><span>Search Emoji</span></div>
        <div t0CommandItem value="calculator" disabled><span>Calculator</span></div>
      </div>
      <div t0CommandSeparator></div>
      <div t0CommandGroup heading="Settings">
        <div t0CommandItem value="profile" shortcut="alt+shift+p"><span>Profile</span><span t0CommandShortcut></span></div>
        <div t0CommandItem value="billing"><span>Billing</span><span t0CommandShortcut>⌘B</span></div>
      </div>
    </div>
  </div>`;

const field = () => screen.getByRole('combobox');
const option = (name: string) => screen.getByRole('option', { name: new RegExp(`^${name}`) });
const highlighted = () =>
  screen.getAllByRole('option').filter((item) => item.hasAttribute('data-highlighted')).map((item) => item.textContent?.trim());
const empty = () => document.querySelector('[data-slot="command-empty"]')!;

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

describe('Command', () => {
  it('is a search field over a list it names, with the first command highlighted', async () => {
    await render(palette(), { imports, componentProperties: { action: vi.fn() } });

    expect(field()).toHaveAccessibleName('Type a command or search...');
    expect(field()).toHaveAttribute('placeholder', 'Type a command or search...');
    const list = screen.getByRole('listbox', { name: 'Type a command or search...' });
    expect(field()).toHaveAttribute('aria-controls', list.id);
    expect(within(list).getAllByRole('option')).toHaveLength(5);
    expect(screen.getByRole('group', { name: 'Suggestions' })).toContainElement(option('Calendar'));
    expect(screen.getByRole('group', { name: 'Settings' })).toContainElement(option('Billing'));

    expect(highlighted()).toEqual(['Calendar']);
    expect(option('Calendar')).toHaveAttribute('aria-selected', 'true');
    expect(field()).toHaveAttribute('aria-activedescendant', option('Calendar').id);
    expect(option('Calculator')).toHaveAttribute('aria-disabled', 'true');
    expect(option('Calendar')).not.toHaveAttribute('aria-disabled');
  });

  it('puts its highlight behind the highlighted command, and writes no mark without one', async () => {
    const user = userEvent.setup();
    await render(palette(), { imports, componentProperties: { action: vi.fn() } });
    expect(document.querySelector('[data-highlight], [data-highlight-target], [data-slot="command-highlight"]')).toBeNull();
    TestBed.resetTestingModule();
    await render(palette().replace('<div t0CommandList>', '<div t0CommandList><span t0CommandHighlight class="bg-primary"></span>'), {
      imports,
      componentProperties: { action: vi.fn() },
    });
    const targets = () => [...document.querySelectorAll('[data-highlight-target]')].map((row) => row.querySelector('span')!.textContent);
    const fill = document.querySelector('[data-slot="command-highlight"]')!;
    expect(fill).toHaveAttribute('aria-hidden', 'true');
    expect(fill).toHaveClass('bg-primary');
    expect(fill).not.toHaveClass('bg-muted');
    await settle();
    expect(targets()).toEqual(['Calendar']);
    await user.click(field());
    await user.keyboard('{ArrowDown}{ArrowDown}');
    await settle();
    expect(targets()).toEqual(['Profile']);
    expect(field()).toHaveFocus();
    await user.keyboard('zzz');
    await settle();
    expect(targets()).toEqual([]);
    expect(empty()).toHaveClass('data-empty:motion-enter');
  });

  it('moves the highlight with the arrow keys, past a disabled command, while focus stays in the field', async () => {
    const user = userEvent.setup();
    await render(palette(), { imports, componentProperties: { action: vi.fn() } });
    await user.click(field());

    await user.keyboard('{ArrowDown}');
    expect(highlighted()).toEqual(['Search Emoji']);
    await user.keyboard('{ArrowDown}');
    expect(highlighted()).toEqual(['Profile⁦Alt+Shift+P⁩']);
    expect(field()).toHaveFocus();
    expect(field()).toHaveAttribute('aria-activedescendant', option('Profile').id);
    await user.keyboard('{ArrowUp}{ArrowUp}{ArrowUp}');
    expect(highlighted()).toEqual(['Billing⌘B']);
  });

  it('stops at the ends when `loop` is false', async () => {
    const user = userEvent.setup();
    await render(palette('[loop]="false"'), { imports, componentProperties: { action: vi.fn() } });
    await user.click(field());
    await user.keyboard('{ArrowUp}');
    expect(highlighted()).toEqual(['Calendar']);
  });

  it('runs the highlighted command on Enter and a pressed command on click, and never a disabled one', async () => {
    const user = userEvent.setup();
    const action = vi.fn();
    await render(palette(), { imports, componentProperties: { action } });
    await user.click(field());

    await user.keyboard('{ArrowDown}{Enter}');
    expect(action).toHaveBeenLastCalledWith('emoji');
    await user.click(option('Billing'));
    expect(action).toHaveBeenLastCalledWith('billing');
    await user.click(option('Calculator'));
    expect(action).toHaveBeenCalledTimes(2);
  });

  it('filters as someone types and highlights the first match', async () => {
    const user = userEvent.setup();
    const action = vi.fn();
    await render(palette(), { imports, componentProperties: { action } });

    await user.type(field(), 'bil');
    expect(screen.getAllByRole('option').map((item) => item.textContent?.trim())).toEqual(['Billing⌘B']);
    expect(highlighted()).toEqual(['Billing⌘B']);
    expect(screen.queryByRole('group', { name: 'Suggestions' })).not.toBeInTheDocument();
    await user.keyboard('{Enter}');
    expect(action).toHaveBeenLastCalledWith('billing');
  });

  // ui-sdk keeps the element as a live region. This is why the part takes its padding off until `data-empty`.
  it('fills CommandEmpty only while no command matches, and marks it with data-empty', async () => {
    const user = userEvent.setup();
    await render(palette(), { imports, componentProperties: { action: vi.fn() } });

    expect(empty()).toHaveAttribute('role', 'status');
    expect(empty()).toHaveTextContent('');
    expect(empty()).not.toHaveAttribute('data-empty');
    expect(empty()).toHaveClass('py-6', 'not-data-empty:py-0');

    await user.type(field(), 'zzz');
    await settle();
    expect(empty()).toHaveTextContent('No results found.');
    expect(empty()).toHaveAttribute('data-empty');
    expect(screen.queryAllByRole('option')).toHaveLength(0);
  });

  it('writes the keys of a command shortcut, keeps text written in the part, and runs the command on the keys', async () => {
    const user = userEvent.setup();
    const action = vi.fn();
    await render(palette(), { imports, componentProperties: { action } });

    const [keys, text] = [...document.querySelectorAll('[data-slot="command-shortcut"]')];
    expect(keys).toHaveTextContent('Alt+Shift+P');
    expect(text).toHaveTextContent('⌘B');
    expect(option('Profile')).toHaveAttribute('aria-keyshortcuts', 'Alt+Shift+P');
    expect(option('Billing')).not.toHaveAttribute('aria-keyshortcuts');

    await user.keyboard('{Alt>}{Shift>}p{/Shift}{/Alt}');
    expect(action).toHaveBeenLastCalledWith('profile');
  });

  it('highlights nothing at first when `autoHighlight` is false', async () => {
    await render(palette('[autoHighlight]="false"'), { imports, componentProperties: { action: vi.fn() } });
    expect(highlighted()).toEqual([]);
    expect(field()).not.toHaveAttribute('aria-activedescendant');
  });

  it('lets a user class win on every part', async () => {
    await render(
      `<div t0Command class="rounded-none!">
        <div t0CommandInput placeholder="Search" class="text-base"></div>
        <div t0CommandEmpty class="text-start">None</div>
        <div t0CommandList class="max-h-40">
          <div t0CommandGroup heading="One" class="p-2">
            <div t0CommandItem value="a" class="px-4">A <span t0CommandShortcut class="text-sm">⌘A</span></div>
          </div>
          <div t0CommandSeparator class="h-0.5"></div>
        </div>
      </div>`,
      { imports },
    );
    const slot = (name: string) => document.querySelector(`[data-slot="${name}"]`)!;
    expect(slot('command')).toHaveClass('rounded-none!', 'bg-popover');
    expect(slot('command')).not.toHaveClass('rounded-xl!');
    expect(field()).toHaveClass('text-base', 'w-full');
    expect(field()).not.toHaveClass('text-sm');
    expect(slot('command-empty')).toHaveClass('text-start');
    expect(slot('command-empty')).not.toHaveClass('text-center');
    expect(slot('command-list')).toHaveClass('max-h-40');
    expect(slot('command-list')).not.toHaveClass('max-h-72');
    expect(slot('command-group')).toHaveClass('p-2');
    expect(slot('command-group')).not.toHaveClass('p-1');
    expect(slot('command-item')).toHaveClass('px-4');
    expect(slot('command-item')).not.toHaveClass('px-2');
    expect(slot('command-shortcut')).toHaveClass('text-sm');
    expect(slot('command-shortcut')).not.toHaveClass('text-xs');
    expect(slot('command-separator')).toHaveClass('h-0.5');
    expect(slot('command-separator')).not.toHaveClass('h-px');
  });
});

describe('CommandInput', () => {
  it('names the field by `aria-label` before the placeholder, and by "Search" with neither', async () => {
    await render(
      `<div t0Command><div t0CommandInput placeholder="Find" aria-label="Search pages"></div><div t0CommandList></div></div>
       <div t0Command><div t0CommandInput></div><div t0CommandList></div></div>`,
      { imports },
    );
    const [named, bare] = screen.getAllByRole('combobox');
    expect(named).toHaveAccessibleName('Search pages');
    expect(named).toHaveAttribute('placeholder', 'Find');
    expect(bare).toHaveAccessibleName('Search');
    expect(bare).not.toHaveAttribute('placeholder');
  });

  it('keeps the name and the placeholder off the wrapper, and draws the field in an input group with a search icon', async () => {
    await render(palette('', 'placeholder="Find" aria-label="Search pages"'), { imports, componentProperties: { action: vi.fn() } });
    const wrapper = document.querySelector('[data-slot="command-input-wrapper"]')!;
    expect(wrapper).not.toHaveAttribute('placeholder');
    expect(wrapper).not.toHaveAttribute('aria-label');
    const group = wrapper.querySelector('[data-slot="input-group"]')!;
    expect(group).toContainElement(field());
    expect(group.querySelector('[data-slot="input-group-addon"] > svg')).toHaveAttribute('aria-hidden', 'true');
  });

  it('disables the field', async () => {
    await render(palette('', 'placeholder="Find" disabled'), { imports, componentProperties: { action: vi.fn() } });
    expect(field()).toBeDisabled();
  });
});

describe('CommandGroup', () => {
  it('draws no label without a heading', async () => {
    await render(
      `<div t0Command><div t0CommandInput></div><div t0CommandList>
        <div t0CommandGroup><div t0CommandItem value="a">A</div></div>
      </div></div>`,
      { imports },
    );
    expect(document.querySelector('[data-slot="command-group-label"]')).not.toBeInTheDocument();
    expect(document.querySelector('[data-slot="command-group"]')).toHaveAttribute('role', 'group');
    expect(document.querySelector('[data-slot="command-group"]')).not.toHaveAttribute('aria-labelledby');
  });
});

describe('CommandDialog', () => {
  const dialog = (attrs = '') => `
    <div t0CommandDialog ${attrs} [open]="open" (openChange)="change($event)">
      <ng-container *t0PopupLazy>
        <div t0Command (action)="action($event.value)">
          <div t0CommandInput placeholder="Search commands..."></div>
          <div t0CommandList><div t0CommandItem value="calendar">Calendar</div></div>
        </div>
      </ng-container>
    </div>`;

  it('renders its commands on the first open, in a dialog named by its title', async () => {
    const view = await render(dialog(), { imports, componentProperties: { open: false, change: vi.fn(), action: vi.fn() } });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();

    view.fixture.componentInstance.open = true;
    view.fixture.detectChanges();
    await settle();
    const popup = screen.getByRole('dialog', { name: 'Command Palette' });
    expect(popup).toHaveAccessibleDescription('Search for a command to run...');
    expect(popup).toHaveAttribute('aria-modal', 'true');
    expect(popup).toContainElement(field());
    expect(field()).toHaveFocus();
    expect(popup).toHaveClass('top-1/3', 'translate-y-0', 'overflow-hidden', 'p-0', 'rounded-xl!');
    expect(popup).not.toHaveClass('p-4', 'top-1/2', '-translate-y-1/2', 'rounded-xl');
    expect(document.querySelector('[data-slot="dialog-header"]')).toHaveClass('sr-only');
    expect(within(popup).queryByRole('button', { name: 'Close' })).not.toBeInTheDocument();
  });

  it('asks to close on Escape and on a press of the backdrop', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    await render(dialog(), { imports, componentProperties: { open: true, change, action: vi.fn() } });
    await settle();

    await user.keyboard('{Escape}');
    expect(change).toHaveBeenLastCalledWith(false);
    change.mockClear();
    await user.click(document.querySelector('[data-slot="dialog-backdrop"]')!);
    expect(change).toHaveBeenLastCalledWith(false);
  });

  it('clears a typed query on the first Escape and asks to close on the second, as ui-sdk does', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    await render(dialog(), { imports, componentProperties: { open: true, change, action: vi.fn() } });
    await settle();

    await user.type(field(), 'cal');
    await user.keyboard('{Escape}');
    expect(field()).toHaveValue('');
    expect(change).not.toHaveBeenCalled();
    await user.keyboard('{Escape}');
    expect(change).toHaveBeenLastCalledWith(false);
  });

  it('takes a title, a description, a user class and a close button', async () => {
    await render(dialog('title="Go to" description="Find a page." showCloseButton class="sm:max-w-md"'), {
      imports,
      componentProperties: { open: true, change: vi.fn(), action: vi.fn() },
    });
    await settle();
    const popup = screen.getByRole('dialog', { name: 'Go to' });
    expect(popup).toHaveAccessibleDescription('Find a page.');
    expect(popup).toHaveClass('sm:max-w-md');
    expect(within(popup).getByRole('button', { name: 'Close' })).toBeInTheDocument();
    // The input is named `title`, and a title attribute on the host would show as a tooltip over the dialog.
    expect(document.querySelector('[t0CommandDialog]')).not.toHaveAttribute('title');
  });
});

describe('Command and an agent', () => {
  it('shows each command list and its dialog to an agent by name, and lets it search, highlight, run and open', async () => {
    const action = vi.fn();
    const change = vi.fn();
    await render(
      `${palette()}
      <div t0CommandDialog [open]="open" (openChange)="open = $event; change($event)">
        <div t0Command (action)="action($event.value)">
          <div t0CommandInput placeholder="Find a page..."></div>
          <div t0CommandList><div t0CommandItem value="home">Home</div><div t0CommandItem value="inbox">Inbox</div></div>
        </div>
      </div>`,
      { imports, componentProperties: { open: false, action, change } },
    );
    const entries = () => agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries()) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries().map((entry) => [entry.component, entry.label])).toEqual([
      ['command', 'Type a command or search...'],
      ['dialog', 'Command Palette'],
      ['command', 'Find a page...'],
    ]);
    const page = entries()[0]!;
    expect(page['items']).toEqual([
      { value: 'calendar', label: 'Calendar' },
      { value: 'emoji', label: 'Search Emoji' },
      { value: 'calculator', label: 'Calculator' },
      { value: 'profile', label: 'Profile' },
      { value: 'billing', label: 'Billing' },
    ]);
    expect(page.actions).toEqual(['setValue', 'setQuery', 'setPages', 'run']);

    const act = async (ref: string, action: string, ...args: unknown[]) => {
      const result = await agent.act({ steps: [{ ref, action, args }] });
      expect(result.ok, result.error?.message).toBe(true);
    };
    const pageField = () => screen.getAllByRole('combobox')[0]!;

    await act('Type a command or search...', 'setValue', 'emoji');
    expect(highlighted()).toEqual(['Search Emoji']);
    await act('Type a command or search...', 'setQuery', 'bil');
    expect(pageField()).toHaveValue('bil');
    expect(within(screen.getAllByRole('listbox')[0]!).getAllByRole('option')).toHaveLength(1);
    await act('Type a command or search...', 'run', 'billing');
    expect(action).toHaveBeenLastCalledWith('billing');
    await act('Type a command or search...', 'setQuery', '');
    expect(within(screen.getAllByRole('listbox')[0]!).getAllByRole('option')).toHaveLength(5);

    await act('Command Palette', 'setOpen', true);
    expect(change).toHaveBeenLastCalledWith(true);
    expect(screen.getByRole('dialog', { name: 'Command Palette' })).toBeInTheDocument();
    await act('Find a page...', 'run', 'inbox');
    expect(action).toHaveBeenLastCalledWith('inbox');
    await act('Command Palette', 'setOpen', false);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

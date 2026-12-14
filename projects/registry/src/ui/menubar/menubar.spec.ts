import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { settle } from '@ui-sdk/core/testing';
import {
  Menubar,
  MenubarCheckboxItem,
  MenubarContent,
  MenubarContentHighlight,
  MenubarGroup,
  MenubarHighlight,
  MenubarItem,
  MenubarLabel,
  MenubarMenu,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarSeparator,
  MenubarShortcut,
  MenubarSub,
  MenubarSubContent,
  MenubarSubTrigger,
  MenubarTrigger,
} from './menubar';

const imports = [
  Menubar,
  MenubarCheckboxItem,
  MenubarContent,
  MenubarContentHighlight,
  MenubarGroup,
  MenubarHighlight,
  MenubarItem,
  MenubarLabel,
  MenubarMenu,
  MenubarRadioGroup,
  MenubarRadioItem,
  MenubarSeparator,
  MenubarShortcut,
  MenubarSub,
  MenubarSubContent,
  MenubarSubTrigger,
  MenubarTrigger,
];

const bar = (barAttrs = '') => `
  <div t0Menubar aria-label="Main" ${barAttrs}>
    <ng-container t0MenubarMenu (action)="action($event.value)">
      <button t0MenubarTrigger>File</button>
      <div t0MenubarContent>
        <div t0MenubarGroup>
          <div t0MenubarLabel>Tabs</div>
          <div t0MenubarItem value="new-tab" shortcut="mod+t">New Tab <span t0MenubarShortcut></span></div>
          <div t0MenubarItem value="new-window">New Window</div>
        </div>
        <div t0MenubarSeparator></div>
        <ng-container t0MenubarSub>
          <div t0MenubarSubTrigger>Share</div>
          <div t0MenubarSubContent>
            <div t0MenubarItem value="email">Email link</div>
            <div t0MenubarItem value="notes">Notes</div>
          </div>
        </ng-container>
        <div t0MenubarItem value="close" destructive data-agent-confirm="Closes every tab">Close all</div>
      </div>
    </ng-container>
    <ng-container t0MenubarMenu (action)="action($event.value)">
      <button t0MenubarTrigger>View</button>
      <div t0MenubarContent>
        <div t0MenubarCheckboxItem value="sidebar">Sidebar</div>
        <div t0MenubarSeparator></div>
        <div t0MenubarRadioGroup defaultValue="comfortable">
          <div t0MenubarLabel inset>Density</div>
          <div t0MenubarRadioItem value="comfortable">Comfortable</div>
          <div t0MenubarRadioItem value="compact">Compact</div>
        </div>
      </div>
    </ng-container>
  </div>`;

const setup = async (barAttrs = '') => {
  const user = userEvent.setup();
  const action = vi.fn();
  await render(bar(barAttrs), { imports, componentProperties: { action } });
  const trigger = (name: string) => screen.getByRole('menuitem', { name });
  return { user, action, file: trigger('File'), view: trigger('View') };
};

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
// One bridge for the file. A step on a `data-agent-confirm` item asks `allow`, which a test flips.
let approve = false;
const agent = createAgent({ allow: (step) => !step.confirm || approve });

describe('Menubar', () => {
  it('renders a named bar whose triggers are menu items and one tab stop', async () => {
    const { file, view } = await setup();
    const menubar = screen.getByRole('menubar', { name: 'Main' });
    expect(menubar).toHaveAttribute('aria-orientation', 'horizontal');
    expect(menubar).toHaveClass('flex', 'h-8', 'rounded-lg', 'border');
    expect(file).toHaveAttribute('aria-haspopup', 'menu');
    expect(file).toHaveAttribute('aria-expanded', 'false');
    expect(file).toHaveAttribute('tabindex', '0');
    expect(view).toHaveAttribute('tabindex', '-1');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('moves between triggers with the arrow keys and wraps', async () => {
    const { user, file, view } = await setup();
    file.focus();
    await user.keyboard('{ArrowRight}');
    expect(view).toHaveFocus();
    expect(view).toHaveAttribute('tabindex', '0');
    expect(file).toHaveAttribute('tabindex', '-1');
    await user.keyboard('{ArrowRight}');
    expect(file).toHaveFocus();
    await user.keyboard('{End}');
    expect(view).toHaveFocus();
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('opens a menu of named items, and Escape returns focus to the trigger', async () => {
    const { user, file } = await setup();
    file.focus();
    await user.keyboard('{Enter}');
    await settle();
    const menu = screen.getByRole('menu');
    expect(file).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getByRole('menubar')).toHaveAttribute('data-open');
    expect(within(menu).getByRole('group', { name: 'Tabs' })).toBeInTheDocument();
    const newTab = within(menu).getByRole('menuitem', { name: /New Tab/ });
    expect(newTab).toHaveFocus();
    expect(newTab).toHaveAttribute('aria-keyshortcuts', 'Control+T');
    expect(menu.querySelector('[data-slot="menu-shortcut"]')).toHaveTextContent('Ctrl+T');
    expect(within(menu).getByRole('menuitem', { name: 'Share' })).toHaveAttribute('aria-haspopup', 'menu');
    expect(within(menu).getAllByRole('separator')).toHaveLength(1);

    await user.keyboard('{ArrowDown}');
    expect(within(menu).getByRole('menuitem', { name: 'New Window' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(file).toHaveFocus();
  });

  it('opens the next menu of the bar with ArrowRight from an item', async () => {
    const { user, file, view } = await setup();
    file.focus();
    await user.keyboard('{ArrowDown}');
    await settle();
    await user.keyboard('{ArrowRight}');
    await settle();
    expect(file).toHaveAttribute('aria-expanded', 'false');
    expect(view).toHaveAttribute('aria-expanded', 'true');
    expect(screen.getAllByRole('menu')).toHaveLength(1);
    expect(screen.getByRole('menuitemcheckbox', { name: 'Sidebar' })).toHaveFocus();
  });

  it('runs an item with Enter, closes and returns focus', async () => {
    const { user, file, action } = await setup();
    file.focus();
    await user.keyboard('{ArrowDown}');
    await settle();
    await user.keyboard('{ArrowDown}{Enter}');
    expect(action).toHaveBeenCalledWith('new-window');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(file).toHaveFocus();
  });

  it('toggles checkbox and radio items and stays open', async () => {
    const { user, view } = await setup();
    await user.click(view);
    const sidebar = screen.getByRole('menuitemcheckbox', { name: 'Sidebar' });
    expect(sidebar).toHaveAttribute('aria-checked', 'false');
    expect(sidebar.querySelector('svg')).toBeNull();
    await user.click(sidebar);
    expect(sidebar).toHaveAttribute('aria-checked', 'true');
    expect(sidebar.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');

    expect(screen.getByRole('menuitemradio', { name: 'Comfortable' })).toHaveAttribute('aria-checked', 'true');
    await user.click(screen.getByRole('menuitemradio', { name: 'Compact' }));
    expect(screen.getByRole('menuitemradio', { name: 'Compact' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('menuitemradio', { name: 'Comfortable' })).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByRole('menu')).toBeInTheDocument();
    expect(screen.getByText('Density')).toHaveAttribute('data-inset');
  });

  it('opens a submenu with ArrowRight and closes it with ArrowLeft', async () => {
    const { user, file, action } = await setup();
    await user.click(file);
    const share = screen.getByRole('menuitem', { name: 'Share' });
    expect(share.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    share.focus();
    await user.keyboard('{ArrowRight}');
    await settle();
    expect(screen.getAllByRole('menu')).toHaveLength(2);
    expect(screen.getByRole('menuitem', { name: 'Email link' })).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(screen.getAllByRole('menu')).toHaveLength(1);
    expect(share).toHaveFocus();

    await user.keyboard('{ArrowRight}');
    await settle();
    await user.keyboard('{ArrowDown}{Enter}');
    expect(action).toHaveBeenCalledWith('notes');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('lets a user class win on the bar, a trigger, the content and an item', async () => {
    const user = userEvent.setup();
    await render(
      `<div t0Menubar aria-label="Tools" class="h-10 w-72">
        <ng-container t0MenubarMenu>
          <button t0MenubarTrigger class="px-3">Open</button>
          <div t0MenubarContent class="min-w-48 p-2">
            <div t0MenubarItem class="px-3" variant="destructive" inset>Reset</div>
          </div>
        </ng-container>
      </div>`,
      { imports },
    );
    const menubar = screen.getByRole('menubar', { name: 'Tools' });
    expect(menubar).toHaveClass('h-10', 'w-72');
    expect(menubar).not.toHaveClass('h-8');
    const trigger = screen.getByRole('menuitem', { name: 'Open' });
    expect(trigger).toHaveClass('px-3', 'aria-expanded:bg-muted');
    expect(trigger).not.toHaveClass('px-1.5');
    await user.click(trigger);
    const menu = screen.getByRole('menu');
    expect(menu).toHaveClass('min-w-48', 'p-2', 'motion-presence', 'border-0', 'shadow-md');
    expect(menu).not.toHaveClass('min-w-36');
    expect(menu).not.toHaveClass('p-1');
    const item = screen.getByRole('menuitem', { name: 'Reset' });
    expect(item).toHaveClass('px-3');
    expect(item).not.toHaveClass('px-1.5');
    expect(item).toHaveAttribute('data-variant', 'destructive');
    expect(item).toHaveAttribute('data-inset');
  });

  it('says it is vertical, and keeps a disabled trigger closed', async () => {
    const user = userEvent.setup();
    await render(
      `<div t0Menubar aria-label="Sections" orientation="vertical">
        <ng-container t0MenubarMenu>
          <button t0MenubarTrigger disabled>Account</button>
          <div t0MenubarContent><div t0MenubarItem value="profile">Profile</div></div>
        </ng-container>
      </div>`,
      { imports },
    );
    expect(screen.getByRole('menubar', { name: 'Sections' })).toHaveAttribute('aria-orientation', 'vertical');
    const account = screen.getByRole('menuitem', { name: 'Account' });
    expect(account).toHaveAttribute('aria-disabled', 'true');
    await user.click(account);
    expect(account).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('writes no mark of a highlight in a bar without one', async () => {
    const { user, file } = await setup();
    await user.hover(file);
    await user.click(file);
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: /New Tab/ })).toHaveFocus();
    expect(document.querySelector('[data-highlight], [data-highlight-target], [data-reached], [data-slot*="highlight"]')).toBeNull();
  });

  it('puts the highlight of the bar behind the trigger that was reached, and behind the one of the open menu while there is one', async () => {
    const user = userEvent.setup();
    const menu = (name: string) => `<ng-container t0MenubarMenu>
      <button t0MenubarTrigger>${name}</button>
      <div t0MenubarContent><div t0MenubarItem value="${name}-one">${name} one</div></div>
    </ng-container>`;
    await render(`<button>Before</button><div t0Menubar aria-label="Main"><span t0MenubarHighlight class="bg-primary"></span>${menu('File')}${menu('Edit')}${menu('View')}</div>`, {
      imports,
    });
    const fill = document.querySelector('[data-slot="menubar-highlight"]')!;
    expect(fill).toHaveAttribute('aria-hidden', 'true');
    expect(fill).toHaveClass('bg-primary');
    expect(fill).not.toHaveClass('bg-muted');
    const target = () => document.querySelector('[data-highlight-target]')?.textContent ?? null;
    const trigger = (name: string) => screen.getByRole('menuitem', { name });
    expect(target()).toBeNull();

    await user.hover(trigger('Edit'));
    await settle();
    expect(target()).toBe('Edit');
    await user.hover(screen.getByRole('button', { name: 'Before' }));
    await settle();
    expect(target()).toBeNull();

    await user.tab();
    await user.tab();
    await settle();
    expect(trigger('File')).toHaveFocus();
    expect(target()).toBe('File');
    await user.keyboard('{ArrowRight}');
    await settle();
    expect(target()).toBe('Edit');
    await user.keyboard('{Enter}');
    await settle();
    await user.keyboard('{ArrowRight}');
    await settle();
    expect(trigger('View')).toHaveAttribute('aria-expanded', 'true');
    expect(target()).toBe('View');
  });

  it('puts the highlight of a menu behind the row with the focus, and a submenu has one of its own', async () => {
    const user = userEvent.setup();
    await render(
      `<div t0Menubar aria-label="Main"><ng-container t0MenubarMenu>
        <button t0MenubarTrigger>Edit</button>
        <div t0MenubarContent>
          <span t0MenubarContentHighlight></span>
          <div t0MenubarItem value="undo">Undo</div>
          <div t0MenubarCheckboxItem value="wrap">Word wrap</div>
          <div t0MenubarRadioGroup defaultValue="tabs"><div t0MenubarRadioItem value="tabs">Tabs</div></div>
          <ng-container t0MenubarSub>
            <div t0MenubarSubTrigger>Find</div>
            <div t0MenubarSubContent>
              <span t0MenubarContentHighlight class="bg-primary"></span>
              <div t0MenubarItem value="replace">Replace</div>
            </div>
          </ng-container>
          <div t0MenubarItem value="delete" variant="destructive">Delete line</div>
        </div>
      </ng-container></div>`,
      { imports },
    );
    const targets = () => [...document.querySelectorAll('[data-highlight-target]')].map((row) => row.textContent!.trim().split(' ')[0]);
    const [fill, subFill] = document.querySelectorAll('[data-slot="menubar-highlight-item"]');
    expect(fill).toHaveAttribute('aria-hidden', 'true');
    expect(subFill).toHaveClass('bg-primary');
    expect(subFill).not.toHaveClass('bg-accent');

    await user.click(screen.getByRole('menuitem', { name: 'Edit' }));
    expect(targets()).toEqual([]);
    for (const row of ['Undo', 'Word', 'Tabs', 'Find']) {
      await user.keyboard('{ArrowDown}');
      await settle();
      expect(targets()).toEqual([row]);
    }
    await user.keyboard('{ArrowRight}');
    await settle();
    expect(targets()).toEqual(['Find', 'Replace']);
    await user.keyboard('{ArrowLeft}{ArrowDown}');
    await settle();
    expect(targets()).toContain('Delete');
    expect(targets()).not.toContain('Find');
    expect(fill).toHaveAttribute('data-variant', 'destructive');
    expect(screen.getByRole('menuitem', { name: 'Delete line' })).toHaveClass('data-highlight-target:bg-transparent!');
  });

  it('lets an agent find the bar, its menus and its submenu by name and run every kind of item', async () => {
    const { action, file, view } = await setup();
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map((entry) => [entry.component, entry.label])).toEqual([
      ['menubar', 'Main'],
      ['menu', 'File'],
      ['menu', 'Share'],
      ['menu', 'View'],
    ]);

    const press = (menu: string, item: string) => agent.act({ steps: [{ ref: menu, action: 'press', args: [item] }] });

    const checked = await press('View', 'Sidebar');
    expect(checked.ok, checked.error?.message).toBe(true);
    expect(screen.getByRole('menuitemcheckbox', { name: 'Sidebar' })).toHaveAttribute('aria-checked', 'true');

    const chosen = await press('View', 'Compact');
    expect(chosen.ok, chosen.error?.message).toBe(true);
    expect(screen.getByRole('menuitemradio', { name: 'Compact' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('menuitemradio', { name: 'Comfortable' })).toHaveAttribute('aria-checked', 'false');

    const ran = await press('File', 'New Window');
    expect(ran.ok, ran.error?.message).toBe(true);
    expect(action).toHaveBeenLastCalledWith('new-window');
    expect(file).toHaveAttribute('aria-expanded', 'false');

    const nested = await press('File', 'Notes');
    expect(nested.ok, nested.error?.message).toBe(true);
    expect(action).toHaveBeenLastCalledWith('notes');
    expect(file).toHaveAttribute('aria-expanded', 'false');

    const opened = await agent.act({ steps: [{ ref: 'View', action: 'setOpen', args: [true] }] });
    expect(opened.ok, opened.error?.message).toBe(true);
    expect(view).toHaveAttribute('aria-expanded', 'true');

    const closed = await agent.act({ steps: [{ ref: 'Main', action: 'close' }] });
    expect(closed.ok, closed.error?.message).toBe(true);
    expect(view).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('keeps a marked item for a person until the app allows it', async () => {
    const { action, file } = await setup();
    const close = { steps: [{ ref: 'File', action: 'press', args: ['Close all'] }] };

    approve = false;
    const refused = await agent.act(close);
    expect(refused.ok).toBe(false);
    expect(refused.error?.message).toContain('Closes every tab');
    expect(action).not.toHaveBeenCalled();
    expect(file).toHaveAttribute('aria-expanded', 'false');

    approve = true;
    const allowed = await agent.act(close);
    approve = false;
    expect(allowed.ok, allowed.error?.message).toBe(true);
    expect(action).toHaveBeenCalledWith('close');
  });
});

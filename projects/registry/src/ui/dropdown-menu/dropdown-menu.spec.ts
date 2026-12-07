import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { checkPattern, settle } from '@ui-sdk/core/testing';
import { PopupLazy } from '@/lib/popup';
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
} from './dropdown-menu';

const imports = [
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuItem,
  MenuLabel,
  MenuRadioGroup,
  MenuRadioItem,
  MenuSeparator,
  MenuShortcut,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
];

const editMenu = (contentAttrs = '') => `
  <ng-container t0Menu (action)="action($event.value)">
    <button t0MenuTrigger variant="outline">Edit</button>
    <div t0MenuContent ${contentAttrs}>
      <div t0MenuGroup>
        <div t0MenuLabel>History</div>
        <div t0MenuItem value="undo" shortcut="mod+z">Undo <span t0MenuShortcut></span></div>
        <div t0MenuItem value="redo">Redo</div>
      </div>
      <div t0MenuSeparator></div>
      <div t0MenuCheckboxItem value="wrap">Word wrap</div>
      <div t0MenuRadioGroup defaultValue="spaces">
        <div t0MenuLabel>Indent</div>
        <div t0MenuRadioItem value="spaces">Spaces</div>
        <div t0MenuRadioItem value="tabs">Tabs</div>
      </div>
      <div t0MenuSeparator></div>
      <ng-container t0MenuSub>
        <div t0MenuSubTrigger>Find</div>
        <div t0MenuSubContent>
          <div t0MenuItem value="find">Find in file</div>
          <div t0MenuItem value="replace">Replace</div>
        </div>
      </ng-container>
      <div t0MenuItem value="delete" destructive>Delete line</div>
    </div>
  </ng-container>`;

const setup = async (contentAttrs = '') => {
  const user = userEvent.setup();
  const action = vi.fn();
  await render(editMenu(contentAttrs), { imports, componentProperties: { action } });
  return { user, action, trigger: screen.getByRole('button', { name: 'Edit' }) };
};

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

describe('Menu', () => {
  it('opens a menu of named items, groups, checkboxes and radios', async () => {
    const { user, trigger } = await setup();
    expect(trigger).toHaveAttribute('aria-haspopup', 'menu');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    await user.click(trigger);
    const menu = screen.getByRole('menu');
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
    expect(within(menu).getByRole('group', { name: 'History' })).toBeInTheDocument();
    expect(within(menu).getByRole('menuitem', { name: /Undo/ })).toHaveAttribute(
      'aria-keyshortcuts',
      'Control+Z',
    );
    expect(menu.querySelector('[data-slot="menu-shortcut"]')).toHaveTextContent('Ctrl+Z');
    expect(within(menu).getByRole('menuitemcheckbox', { name: 'Word wrap' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
    expect(within(menu).getByRole('menuitemradio', { name: 'Spaces' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    expect(within(menu).getByRole('menuitem', { name: 'Find' })).toHaveAttribute(
      'aria-haspopup',
      'menu',
    );
    expect(within(menu).getAllByRole('separator')).toHaveLength(2);
  });

  it('moves with arrow keys and typeahead, and Escape returns focus to the trigger', async () => {
    const { user, trigger } = await setup();
    trigger.focus();
    await user.keyboard('{Enter}');
    await settle();
    expect(screen.getByRole('menuitem', { name: /Undo/ })).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Redo' })).toHaveFocus();
    await user.keyboard('{ArrowUp}{ArrowUp}');
    expect(screen.getByRole('menuitem', { name: 'Delete line' })).toHaveFocus();
    await user.keyboard('t');
    expect(screen.getByRole('menuitemradio', { name: 'Tabs' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('runs an item with Enter, closes and returns focus', async () => {
    const { user, trigger, action } = await setup();
    trigger.focus();
    await user.keyboard('{ArrowDown}');
    await settle();
    await user.keyboard('{ArrowDown}{Enter}');
    expect(action).toHaveBeenCalledWith('redo');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(trigger).toHaveFocus();
  });

  it('toggles checkbox and radio items and stays open', async () => {
    const { user, trigger } = await setup();
    await user.click(trigger);
    await user.click(screen.getByRole('menuitemcheckbox', { name: 'Word wrap' }));
    expect(screen.getByRole('menuitemcheckbox', { name: 'Word wrap' })).toHaveAttribute(
      'aria-checked',
      'true',
    );
    await user.click(screen.getByRole('menuitemradio', { name: 'Tabs' }));
    expect(screen.getByRole('menuitemradio', { name: 'Tabs' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('menuitemradio', { name: 'Spaces' })).toHaveAttribute(
      'aria-checked',
      'false',
    );
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('opens a submenu with ArrowRight and closes it with ArrowLeft', async () => {
    const { user, trigger, action } = await setup();
    await user.click(trigger);
    const find = screen.getByRole('menuitem', { name: 'Find' });
    find.focus();
    await user.keyboard('{ArrowRight}');
    await settle();
    expect(screen.getAllByRole('menu')).toHaveLength(2);
    expect(screen.getByRole('menuitem', { name: 'Find in file' })).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(screen.getAllByRole('menu')).toHaveLength(1);
    expect(find).toHaveFocus();

    await user.keyboard('{ArrowRight}');
    await settle();
    await user.keyboard('{ArrowDown}{Enter}');
    expect(action).toHaveBeenCalledWith('replace');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('styles its trigger as a button and lets a user class win on content and items', async () => {
    const user = userEvent.setup();
    await render(
      `<ng-container t0Menu>
        <button t0MenuTrigger variant="ghost" size="icon" aria-label="More">...</button>
        <div t0MenuContent class="min-w-48 p-2">
          <div t0MenuItem class="px-3">Open</div>
        </div>
      </ng-container>`,
      { imports },
    );
    const trigger = screen.getByRole('button', { name: 'More' });
    expect(trigger).toHaveAttribute('data-variant', 'ghost');
    expect(trigger).toHaveAttribute('data-size', 'icon');
    await user.click(trigger);
    const menu = screen.getByRole('menu');
    expect(menu).toHaveClass('min-w-48', 'p-2', 'motion-presence', 'motion-slide', 'border-0');
    expect(menu).not.toHaveClass('min-w-32');
    expect(menu).not.toHaveClass('p-1');
    const item = screen.getByRole('menuitem', { name: 'Open' });
    expect(item).toHaveClass('px-3');
    expect(item).not.toHaveClass('px-1.5');
  });

  it('renders lazy items on first open, focuses the first, and keeps them after closing', async () => {
    const user = userEvent.setup();
    const action = vi.fn();
    await render(
      `<ng-container t0Menu (action)="action($event.value)">
        <button t0MenuTrigger>Row 1</button>
        <div t0MenuContent class="w-40">
          <ng-container *t0PopupLazy>
            <div t0MenuItem value="edit">Edit</div>
            <div t0MenuItem value="archive">Archive</div>
          </ng-container>
        </div>
      </ng-container>`,
      { imports: [...imports, PopupLazy], componentProperties: { action } },
    );
    const content = document.querySelector('[data-slot="menu-content"]')!;
    expect(content).toHaveClass('w-40', 'motion-presence');
    expect(content.querySelector('[data-slot="menu-item"]')).toBeNull();

    const trigger = screen.getByRole('button', { name: 'Row 1' });
    trigger.focus();
    await user.keyboard('{Enter}');
    await settle();
    expect(screen.getByRole('menuitem', { name: 'Edit' })).toHaveFocus();
    await user.keyboard('{ArrowDown}{Enter}');
    expect(action).toHaveBeenCalledWith('archive');
    expect(trigger).toHaveFocus();
    expect(content.querySelectorAll('[data-slot="menu-item"]')).toHaveLength(2);
  });

  it('passes the menu pattern check', async () => {
    const { user, trigger } = await setup();
    await user.click(trigger);
    await settle();
    await checkPattern(screen.getByRole('menu'), 'menu');
  });

  it('lets an agent run an item by name', async () => {
    const { action } = await setup();
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map((entry) => entry.label)).toContain('Edit');
    const result = await agent.act({ steps: [{ ref: 'Edit', action: 'press', args: ['Redo'] }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(action).toHaveBeenCalledWith('redo');
  });
});

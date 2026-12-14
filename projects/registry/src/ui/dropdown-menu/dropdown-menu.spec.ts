import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { settle } from '@ui-sdk/core/testing';
import { PopupLazy } from '@/lib/popup';
import {
  Menu,
  MenuCheckboxItem,
  MenuContent,
  MenuGroup,
  MenuHighlight,
  MenuItem,
  MenuGroupLabel,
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
  MenuHighlight,
  MenuItem,
  MenuGroupLabel,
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
        <div t0MenuGroupLabel>History</div>
        <div t0MenuItem value="undo" shortcut="mod+z">Undo <span t0MenuShortcut></span></div>
        <div t0MenuItem value="redo">Redo</div>
      </div>
      <div t0MenuSeparator></div>
      <div t0MenuCheckboxItem value="wrap">Word wrap</div>
      <div t0MenuRadioGroup defaultValue="spaces">
        <div t0MenuGroupLabel>Indent</div>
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
      <div t0MenuItem value="delete" destructive data-agent-confirm="Deletes the current line">Delete line</div>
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
// One bridge for the file. A step on a `data-agent-confirm` item asks `allow`, which a test flips.
let approve = false;
const agent = createAgent({ allow: (step) => !step.confirm || approve });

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

  it('closes an open submenu on the first press of another item, as ui-sdk does, and runs the item on the next', async () => {
    const { user, action, trigger } = await setup();
    await user.click(trigger);
    await user.hover(screen.getByRole('menuitem', { name: 'Find' }));
    expect(await screen.findByRole('menuitem', { name: 'Find in file' })).toBeInTheDocument();

    const undo = screen.getByRole('menuitem', { name: /Undo/ });
    await user.click(undo);
    expect(action).not.toHaveBeenCalled();
    expect(screen.queryByRole('menuitem', { name: 'Find in file' })).not.toBeInTheDocument();
    expect(screen.getByRole('menu', { name: 'Edit' })).toBeInTheDocument();

    await user.click(undo);
    expect(action).toHaveBeenCalledWith('undo');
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

  it('marks destructive and inset rows, and draws its check and chevron as hidden icons', async () => {
    const user = userEvent.setup();
    await render(
      `<ng-container t0Menu>
        <button t0MenuTrigger>View</button>
        <div t0MenuContent>
          <div t0MenuGroupLabel inset>Panels</div>
          <div t0MenuCheckboxItem value="sidebar" inset defaultChecked>Sidebar</div>
          <div t0MenuCheckboxItem value="minimap">Minimap</div>
          <div t0MenuItem value="zoom" inset>Zoom in</div>
          <ng-container t0MenuSub>
            <div t0MenuSubTrigger inset>More</div>
            <div t0MenuSubContent><div t0MenuItem value="reset" destructive>Reset</div></div>
          </ng-container>
          <div t0MenuItem value="close" variant="destructive">Close window</div>
        </div>
      </ng-container>`,
      { imports },
    );
    await user.click(screen.getByRole('button', { name: 'View' }));

    expect(screen.getByRole('menuitem', { name: 'Close window' })).toHaveAttribute('data-variant', 'destructive');
    const zoom = screen.getByRole('menuitem', { name: 'Zoom in' });
    expect(zoom).toHaveAttribute('data-variant', 'default');
    expect(zoom).toHaveAttribute('data-inset');
    expect(screen.getByRole('menuitem', { name: 'Close window' })).not.toHaveAttribute('data-inset');
    expect(screen.getByText('Panels')).toHaveAttribute('data-inset');

    const sidebar = screen.getByRole('menuitemcheckbox', { name: 'Sidebar' });
    expect(sidebar).toHaveAttribute('data-inset');
    expect(sidebar.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(sidebar.querySelector('svg')).toHaveClass('motion-wipe');
    expect(screen.getByRole('menuitemcheckbox', { name: 'Minimap' }).querySelector('svg')).toBeNull();

    const more = screen.getByRole('menuitem', { name: 'More' });
    expect(more).toHaveAttribute('data-inset');
    expect(more.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    more.focus();
    await user.keyboard('{ArrowRight}');
    await settle();
    // ui-sdk's own `destructive` input draws the same look.
    expect(screen.getByRole('menuitem', { name: 'Reset' })).toHaveAttribute('data-variant', 'destructive');
  });

  it('writes no mark of the highlight in a menu without one', async () => {
    const { user, trigger } = await setup();
    await user.click(trigger);
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: /Undo/ })).toHaveFocus();
    expect(document.querySelector('[data-highlight], [data-highlight-target], [data-slot="menu-highlight-item"]')).toBeNull();
  });

  it('puts its highlight behind the row with the focus, and a submenu has one of its own', async () => {
    const user = userEvent.setup();
    await render(
      `<ng-container t0Menu>
        <button t0MenuTrigger>Edit</button>
        <div t0MenuContent>
          <span t0MenuHighlight></span>
          <div t0MenuItem value="undo">Undo</div>
          <div t0MenuCheckboxItem value="wrap">Word wrap</div>
          <div t0MenuRadioGroup defaultValue="tabs"><div t0MenuRadioItem value="tabs">Tabs</div></div>
          <ng-container t0MenuSub>
            <div t0MenuSubTrigger>Find</div>
            <div t0MenuSubContent>
              <span t0MenuHighlight class="bg-primary"></span>
              <div t0MenuItem value="replace">Replace</div>
            </div>
          </ng-container>
          <div t0MenuItem value="delete" variant="destructive">Delete line</div>
        </div>
      </ng-container>`,
      { imports },
    );
    const targets = () => [...document.querySelectorAll('[data-highlight-target]')].map((row) => row.textContent!.trim().split(' ')[0]);
    const [fill, subFill] = document.querySelectorAll('[data-slot="menu-highlight-item"]');
    expect(fill).toHaveAttribute('aria-hidden', 'true');
    expect(subFill).toHaveClass('bg-primary');
    expect(subFill).not.toHaveClass('bg-accent');

    await user.click(screen.getByRole('button', { name: 'Edit' }));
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

  it('draws a check at once when it was set before its row was made, and draws in one that is set later', async () => {
    const user = userEvent.setup();
    await render(
      `<ng-container t0Menu>
        <button t0MenuTrigger>View</button>
        <div t0MenuContent>
          <ng-container *t0PopupLazy>
            <div t0MenuCheckboxItem value="ruler" defaultChecked>Ruler</div>
            <div t0MenuCheckboxItem value="grid">Grid</div>
            <div t0MenuRadioGroup defaultValue="small">
              <div t0MenuRadioItem value="small">Small</div>
              <div t0MenuRadioItem value="large">Large</div>
            </div>
          </ng-container>
        </div>
      </ng-container>`,
      { imports: [...imports, PopupLazy] },
    );
    await user.click(screen.getByRole('button', { name: 'View' }));
    const atOnce = (name: string) => screen.getByText(name).querySelector('svg')!.classList.contains('data-starting-style:[clip-path:none]!');
    expect([atOnce('Ruler'), atOnce('Small')]).toEqual([true, true]);
    for (const name of ['Grid', 'Large', 'Ruler', 'Ruler', 'Small']) await user.click(screen.getByText(name));
    expect([atOnce('Grid'), atOnce('Ruler'), atOnce('Small')]).toEqual([false, false, false]);
  });

  it('lets an agent find the menu and its submenu by name and run every kind of item', async () => {
    const { action, trigger } = await setup();
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map((entry) => [entry.component, entry.label])).toEqual([
      ['menu', 'Edit'],
      ['menu', 'Find'],
    ]);

    const press = (item: string) => agent.act({ steps: [{ ref: 'Edit', action: 'press', args: [item] }] });

    const checked = await press('Word wrap');
    expect(checked.ok, checked.error?.message).toBe(true);
    expect(screen.getByRole('menuitemcheckbox', { name: 'Word wrap' })).toHaveAttribute('aria-checked', 'true');

    const chosen = await press('Tabs');
    expect(chosen.ok, chosen.error?.message).toBe(true);
    expect(screen.getByRole('menuitemradio', { name: 'Tabs' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('menuitemradio', { name: 'Spaces' })).toHaveAttribute('aria-checked', 'false');

    const ran = await press('Redo');
    expect(ran.ok, ran.error?.message).toBe(true);
    expect(action).toHaveBeenLastCalledWith('redo');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    const nested = await press('Replace');
    expect(nested.ok, nested.error?.message).toBe(true);
    expect(action).toHaveBeenLastCalledWith('replace');
    expect(trigger).toHaveAttribute('aria-expanded', 'false');
  });

  it('keeps a marked item for a person until the app allows it', async () => {
    const { action, trigger } = await setup();
    const remove = { steps: [{ ref: 'Edit', action: 'press', args: ['Delete line'] }] };

    approve = false;
    const refused = await agent.act(remove);
    expect(refused.ok).toBe(false);
    expect(refused.error?.message).toContain('Deletes the current line');
    expect(action).not.toHaveBeenCalled();
    expect(trigger).toHaveAttribute('aria-expanded', 'false');

    approve = true;
    const allowed = await agent.act(remove);
    approve = false;
    expect(allowed.ok, allowed.error?.message).toBe(true);
    expect(action).toHaveBeenCalledWith('delete');
  });
});

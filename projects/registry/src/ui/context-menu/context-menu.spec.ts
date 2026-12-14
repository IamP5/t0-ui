import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { settle } from '@ui-sdk/core/testing';
import { PopupLazy } from '@/lib/popup';
import {
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuHighlight,
  ContextMenuItem,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  MenuContextTrigger,
  ContextMenuLabel,
} from './context-menu';

const imports = [
  ContextMenu,
  ContextMenuCheckboxItem,
  ContextMenuContent,
  ContextMenuGroup,
  ContextMenuHighlight,
  ContextMenuItem,
  ContextMenuRadioGroup,
  ContextMenuRadioItem,
  ContextMenuSeparator,
  ContextMenuShortcut,
  ContextMenuSub,
  ContextMenuSubContent,
  ContextMenuSubTrigger,
  MenuContextTrigger,
  ContextMenuLabel,
];

const canvasMenu = (areaAttrs = 'tabindex="0"') => `
  <ng-container t0ContextMenu (action)="action($event.value)">
    <div t0MenuContextTrigger aria-label="Canvas" ${areaAttrs}>Canvas</div>
    <div t0ContextMenuContent aria-label="Canvas actions">
      <div t0ContextMenuGroup>
        <div t0ContextMenuLabel>History</div>
        <div t0ContextMenuItem value="undo" shortcut="mod+z">Undo <span t0ContextMenuShortcut></span></div>
        <div t0ContextMenuItem value="redo">Redo</div>
      </div>
      <div t0ContextMenuSeparator></div>
      <div t0ContextMenuCheckboxItem value="grid">Show grid</div>
      <div t0ContextMenuRadioGroup defaultValue="fit">
        <div t0ContextMenuLabel>Zoom</div>
        <div t0ContextMenuRadioItem value="fit">Fit</div>
        <div t0ContextMenuRadioItem value="fill">Fill</div>
      </div>
      <div t0ContextMenuSeparator></div>
      <ng-container t0ContextMenuSub>
        <div t0ContextMenuSubTrigger>Arrange</div>
        <div t0ContextMenuSubContent>
          <div t0ContextMenuItem value="front">Bring to front</div>
          <div t0ContextMenuItem value="back">Send to back</div>
        </div>
      </ng-container>
      <div t0ContextMenuItem value="delete" destructive data-agent-confirm="Deletes the selected layer">Delete layer</div>
    </div>
  </ng-container>`;

const setup = async (areaAttrs?: string) => {
  const user = userEvent.setup();
  const action = vi.fn();
  await render(canvasMenu(areaAttrs), { imports, componentProperties: { action } });
  return { user, action, area: screen.getByText('Canvas') };
};

const rightClick = async (user: ReturnType<typeof userEvent.setup>, target: Element) => {
  await user.pointer({ keys: '[MouseRight]', target });
  await settle();
};

// A browser answers Shift+F10 and the menu key with a `contextmenu` event on the focused element,
// with `button` 0. jsdom has no browser menu and sends nothing, so the test sends the event.
const openFromTheKeyboard = async (area: HTMLElement) => {
  area.focus();
  const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 0 });
  area.dispatchEvent(event);
  await settle();
  return event;
};

// The bridge names a context menu by the `aria-label` of its area. The area has no role, so its
// text alone names nothing, and the fixture gives it the label.
// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
// One bridge for the file. A step on a `data-agent-confirm` item asks `allow`, which a test flips.
let approve = false;
const agent = createAgent({ allow: (step) => !step.confirm || approve });

describe('ContextMenu', () => {
  it('opens at a right-click with named items, groups, checkboxes and radios', async () => {
    const { user, area } = await setup();
    expect(area).toHaveAttribute('data-slot', 'menu-context-trigger');
    expect(area).toHaveAttribute('data-closed');
    expect(area).toHaveClass('select-none');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    await rightClick(user, area);
    const menu = screen.getByRole('menu', { name: 'Canvas actions' });
    expect(menu).toHaveFocus();
    expect(area).toHaveAttribute('data-open');
    expect(area).not.toHaveAttribute('data-closed');
    expect(within(menu).getByRole('group', { name: 'History' })).toBeInTheDocument();
    expect(within(menu).getByRole('menuitem', { name: /Undo/ })).toHaveAttribute('aria-keyshortcuts', 'Control+Z');
    expect(menu.querySelector('[data-slot="menu-shortcut"]')).toHaveTextContent('Ctrl+Z');
    expect(within(menu).getByRole('menuitemcheckbox', { name: 'Show grid' })).toHaveAttribute('aria-checked', 'false');
    expect(within(menu).getByRole('menuitemradio', { name: 'Fit' })).toHaveAttribute('aria-checked', 'true');
    expect(within(menu).getByRole('menuitem', { name: 'Arrange' })).toHaveAttribute('aria-haspopup', 'menu');
    expect(within(menu).getAllByRole('separator')).toHaveLength(2);
  });

  it('opens from the keyboard on its first item, moves with arrows and typeahead, and Escape returns focus to the area', async () => {
    const { user, area } = await setup();
    const event = await openFromTheKeyboard(area);
    expect(event.defaultPrevented).toBe(true);
    expect(screen.getByRole('menuitem', { name: /Undo/ })).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: 'Redo' })).toHaveFocus();
    await user.keyboard('{ArrowUp}{ArrowUp}');
    expect(screen.getByRole('menuitem', { name: 'Delete layer' })).toHaveFocus();
    await user.keyboard('f');
    expect(screen.getByRole('menuitemradio', { name: 'Fit' })).toHaveFocus();
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(area).toHaveFocus();
  });

  it('runs an item with Enter, closes and returns focus to the area', async () => {
    const { user, area, action } = await setup();
    await rightClick(user, area);
    await user.keyboard('{ArrowDown}{ArrowDown}{Enter}');
    expect(action).toHaveBeenCalledWith('redo');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
    expect(area).toHaveFocus();
  });

  it('toggles checkbox and radio items and stays open', async () => {
    const { user, area } = await setup();
    await rightClick(user, area);
    await user.click(screen.getByRole('menuitemcheckbox', { name: 'Show grid' }));
    expect(screen.getByRole('menuitemcheckbox', { name: 'Show grid' })).toHaveAttribute('aria-checked', 'true');
    await user.click(screen.getByRole('menuitemradio', { name: 'Fill' }));
    expect(screen.getByRole('menuitemradio', { name: 'Fill' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('menuitemradio', { name: 'Fit' })).toHaveAttribute('aria-checked', 'false');
    expect(screen.getByRole('menu')).toBeInTheDocument();
  });

  it('opens a submenu with ArrowRight and closes it with ArrowLeft', async () => {
    const { user, area, action } = await setup();
    await rightClick(user, area);
    const arrange = screen.getByRole('menuitem', { name: 'Arrange' });
    arrange.focus();
    await user.keyboard('{ArrowRight}');
    await settle();
    expect(screen.getAllByRole('menu')).toHaveLength(2);
    expect(screen.getByRole('menuitem', { name: 'Bring to front' })).toHaveFocus();
    await user.keyboard('{ArrowLeft}');
    expect(screen.getAllByRole('menu')).toHaveLength(1);
    expect(arrange).toHaveFocus();

    await user.keyboard('{ArrowRight}');
    await settle();
    await user.keyboard('{ArrowDown}{Enter}');
    expect(action).toHaveBeenCalledWith('back');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('closes an open submenu on the first press of another item, as ui-sdk does, and runs the item on the next', async () => {
    const { user, action, area } = await setup();
    await rightClick(user, area);
    await user.hover(screen.getByRole('menuitem', { name: 'Arrange' }));
    expect(await screen.findByRole('menuitem', { name: 'Bring to front' })).toBeInTheDocument();

    const redo = screen.getByRole('menuitem', { name: 'Redo' });
    await user.click(redo);
    expect(action).not.toHaveBeenCalled();
    expect(screen.queryByRole('menuitem', { name: 'Bring to front' })).not.toBeInTheDocument();
    expect(screen.getByRole('menu', { name: 'Canvas actions' })).toBeInTheDocument();

    await user.click(redo);
    expect(action).toHaveBeenCalledWith('redo');
  });

  it('leaves the browser menu to a disabled area', async () => {
    const { area } = await setup('tabindex="0" disabled');
    expect(area).toHaveAttribute('data-disabled');
    const event = new MouseEvent('contextmenu', { bubbles: true, cancelable: true, button: 2 });
    area.dispatchEvent(event);
    await settle();
    expect(event.defaultPrevented).toBe(false);
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();
  });

  it('lets a user class win on the area, the content and the items', async () => {
    const user = userEvent.setup();
    await render(
      `<ng-container t0ContextMenu>
        <div t0MenuContextTrigger class="rounded-xl select-text">Notes</div>
        <div t0ContextMenuContent class="min-w-48 p-2">
          <div t0ContextMenuItem class="px-3">Open</div>
        </div>
      </ng-container>`,
      { imports },
    );
    const area = screen.getByText('Notes');
    expect(area).toHaveClass('rounded-xl', 'select-text');
    expect(area).not.toHaveClass('select-none');
    await rightClick(user, area);
    const menu = screen.getByRole('menu');
    expect(menu).toHaveClass('min-w-48', 'p-2', 'motion-presence', 'motion-slide', 'border-0');
    expect(menu).not.toHaveClass('min-w-36');
    expect(menu).not.toHaveClass('p-1');
    const item = screen.getByRole('menuitem', { name: 'Open' });
    expect(item).toHaveClass('px-3');
    expect(item).not.toHaveClass('px-1.5');
  });

  it('marks destructive and inset rows, and draws its check and chevron as hidden icons', async () => {
    const user = userEvent.setup();
    await render(
      `<ng-container t0ContextMenu>
        <div t0MenuContextTrigger>Panels area</div>
        <div t0ContextMenuContent>
          <div t0ContextMenuLabel inset>Panels</div>
          <div t0ContextMenuCheckboxItem value="sidebar" inset defaultChecked>Sidebar</div>
          <div t0ContextMenuCheckboxItem value="minimap">Minimap</div>
          <div t0ContextMenuItem value="zoom" inset>Zoom in</div>
          <ng-container t0ContextMenuSub>
            <div t0ContextMenuSubTrigger inset>More</div>
            <div t0ContextMenuSubContent><div t0ContextMenuItem value="reset" destructive>Reset</div></div>
          </ng-container>
          <div t0ContextMenuItem value="close" variant="destructive">Close window</div>
        </div>
      </ng-container>`,
      { imports },
    );
    await rightClick(user, screen.getByText('Panels area'));

    expect(screen.getByRole('menuitem', { name: 'Close window' })).toHaveAttribute('data-variant', 'destructive');
    const zoom = screen.getByRole('menuitem', { name: 'Zoom in' });
    expect(zoom).toHaveAttribute('data-variant', 'default');
    expect(zoom).toHaveAttribute('data-inset');
    expect(screen.getByRole('menuitem', { name: 'Close window' })).not.toHaveAttribute('data-inset');
    expect(screen.getByText('Panels')).toHaveAttribute('data-inset');

    const sidebar = screen.getByRole('menuitemcheckbox', { name: 'Sidebar' });
    expect(sidebar).toHaveAttribute('data-inset');
    expect(sidebar.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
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
    const { user, area } = await setup();
    await rightClick(user, area);
    await user.keyboard('{ArrowDown}');
    expect(screen.getByRole('menuitem', { name: /Undo/ })).toHaveFocus();
    expect(document.querySelector('[data-highlight], [data-highlight-target], [data-slot="context-menu-highlight-item"]')).toBeNull();
  });

  it('puts its highlight behind the row with the focus, and a submenu has one of its own', async () => {
    const user = userEvent.setup();
    await render(
      `<ng-container t0ContextMenu>
        <div t0MenuContextTrigger tabindex="0" aria-label="Canvas">Canvas</div>
        <div t0ContextMenuContent>
          <span t0ContextMenuHighlight></span>
          <div t0ContextMenuItem value="undo">Undo</div>
          <div t0ContextMenuCheckboxItem value="wrap">Word wrap</div>
          <div t0ContextMenuRadioGroup defaultValue="tabs"><div t0ContextMenuRadioItem value="tabs">Tabs</div></div>
          <ng-container t0ContextMenuSub>
            <div t0ContextMenuSubTrigger>Find</div>
            <div t0ContextMenuSubContent>
              <span t0ContextMenuHighlight class="bg-primary"></span>
              <div t0ContextMenuItem value="replace">Replace</div>
            </div>
          </ng-container>
          <div t0ContextMenuItem value="delete" variant="destructive">Delete line</div>
        </div>
      </ng-container>`,
      { imports },
    );
    const targets = () => [...document.querySelectorAll('[data-highlight-target]')].map((row) => row.textContent!.trim().split(' ')[0]);
    const [fill, subFill] = document.querySelectorAll('[data-slot="context-menu-highlight-item"]');
    expect(fill).toHaveAttribute('aria-hidden', 'true');
    expect(subFill).toHaveClass('bg-primary');
    expect(subFill).not.toHaveClass('bg-accent');

    await rightClick(user, screen.getByText('Canvas'));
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

  it('renders lazy items on first open and keeps them after closing', async () => {
    const user = userEvent.setup();
    const action = vi.fn();
    await render(
      `<ng-container t0ContextMenu (action)="action($event.value)">
        <div t0MenuContextTrigger tabindex="0">Row 1</div>
        <div t0ContextMenuContent class="w-40">
          <ng-container *t0PopupLazy>
            <div t0ContextMenuItem value="edit">Edit</div>
            <div t0ContextMenuItem value="archive">Archive</div>
          </ng-container>
        </div>
      </ng-container>`,
      { imports: [...imports, PopupLazy], componentProperties: { action } },
    );
    const content = document.querySelector('[data-slot="menu-content"]')!;
    expect(content).toHaveClass('w-40', 'motion-presence');
    expect(content.querySelector('[data-slot="menu-item"]')).toBeNull();

    const area = screen.getByText('Row 1');
    await openFromTheKeyboard(area);
    expect(screen.getByRole('menuitem', { name: 'Edit' })).toHaveFocus();
    await user.keyboard('{ArrowDown}{Enter}');
    expect(action).toHaveBeenCalledWith('archive');
    expect(area).toHaveFocus();
    expect(content.querySelectorAll('[data-slot="menu-item"]')).toHaveLength(2);
  });

  it('lets an agent find the menu and its submenu by name and run every kind of item', async () => {
    const { action, area } = await setup();
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map((entry) => [entry.component, entry.label])).toEqual([
      ['menu', 'Canvas'],
      ['menu', 'Arrange'],
    ]);

    const press = (item: string) => agent.act({ steps: [{ ref: 'Canvas', action: 'press', args: [item] }] });

    const checked = await press('Show grid');
    expect(checked.ok, checked.error?.message).toBe(true);
    expect(screen.getByRole('menuitemcheckbox', { name: 'Show grid' })).toHaveAttribute('aria-checked', 'true');

    const chosen = await press('Fill');
    expect(chosen.ok, chosen.error?.message).toBe(true);
    expect(screen.getByRole('menuitemradio', { name: 'Fill' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByRole('menuitemradio', { name: 'Fit' })).toHaveAttribute('aria-checked', 'false');

    const ran = await press('Redo');
    expect(ran.ok, ran.error?.message).toBe(true);
    expect(action).toHaveBeenLastCalledWith('redo');
    expect(area).toHaveAttribute('data-closed');
    expect(screen.queryByRole('menu')).not.toBeInTheDocument();

    const nested = await press('Send to back');
    expect(nested.ok, nested.error?.message).toBe(true);
    expect(action).toHaveBeenLastCalledWith('back');
    expect(area).toHaveAttribute('data-closed');

    const opened = await agent.act({ steps: [{ ref: 'Canvas', action: 'setOpen', args: [true] }] });
    expect(opened.ok, opened.error?.message).toBe(true);
    expect(screen.getByRole('menu', { name: 'Canvas actions' })).toBeInTheDocument();
    expect(area).toHaveAttribute('data-open');
  });

  it('keeps a marked item for a person until the app allows it', async () => {
    const { action, area } = await setup();
    const remove = { steps: [{ ref: 'Canvas', action: 'press', args: ['Delete layer'] }] };

    approve = false;
    const refused = await agent.act(remove);
    expect(refused.ok).toBe(false);
    expect(refused.error?.message).toContain('Deletes the selected layer');
    expect(action).not.toHaveBeenCalled();
    expect(area).toHaveAttribute('data-closed');

    approve = true;
    const allowed = await agent.act(remove);
    approve = false;
    expect(allowed.ok, allowed.error?.message).toBe(true);
    expect(action).toHaveBeenCalledWith('delete');
  });
});

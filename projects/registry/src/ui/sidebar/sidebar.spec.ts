import { signal } from '@angular/core';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { LucidePanelLeft } from '@lucide/angular';
import { createAgent } from '@ui-sdk/angular/agent';
import { agentEntries } from '../../../testing/agent';
import {
  SIDEBAR_COOKIE_NAME,
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuHighlight,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
  sidebarMenuButtonVariants,
  type SidebarOpenChange,
} from './sidebar';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

const imports = [
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarGroupAction,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarHeader,
  SidebarInput,
  SidebarInset,
  SidebarMenu,
  SidebarMenuAction,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuHighlight,
  SidebarMenuItem,
  SidebarMenuSkeleton,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  SidebarRail,
  SidebarSeparator,
  SidebarTrigger,
];

const page = (provider = '', sidebar = 'collapsible="icon"') => `
  <div t0SidebarProvider #app="t0SidebarProvider" ${provider}>
    <aside t0Sidebar aria-label="Main navigation" ${sidebar}>
      <div t0SidebarContent>
        <ul t0SidebarMenu>
          <li t0SidebarMenuItem><a t0SidebarMenuButton href="#inbox">Inbox</a></li>
        </ul>
      </div>
      <button t0SidebarRail></button>
    </aside>
    <main t0SidebarInset>
      <button t0SidebarTrigger></button>
      <output>{{ app.state().state }}</output>
    </main>
  </div>`;

const root = () => document.querySelector<HTMLElement>('[data-slot="sidebar"]')!;
const trigger = () => document.querySelector<HTMLElement>('[data-sidebar="trigger"]')!;
const rail = () => document.querySelector<HTMLElement>('[data-sidebar="rail"]')!;
/** The page's `<output>`. ui-sdk's shared live regions sit on the body, outside the inset. */
const state = () => within(document.querySelector<HTMLElement>('main')!).getByRole('status');
const cookie = () => document.cookie.split('; ').find((entry) => entry.startsWith(`${SIDEBAR_COOKIE_NAME}=`));

/** jsdom has no `matchMedia`. The sidebar asks it once whether the viewport is narrower than 768px. */
const viewport = (narrow: boolean) =>
  vi.stubGlobal('matchMedia', () => ({ matches: narrow, addEventListener: () => {}, removeEventListener: () => {} }));

describe('Sidebar', () => {
  beforeEach(() => {
    document.cookie = `${SIDEBAR_COOKIE_NAME}=; path=/; max-age=0`;
    viewport(false);
  });
  afterEach(() => vi.unstubAllGlobals());

  it('starts expanded, and its trigger collapses and expands it', async () => {
    const user = userEvent.setup();
    await render(page(), { imports });
    expect(root()).toHaveAttribute('data-state', 'expanded');
    expect(root()).toHaveAttribute('data-collapsible', '');
    expect(root()).toHaveAttribute('data-side', 'left');
    expect(root()).toHaveAttribute('data-variant', 'sidebar');
    expect(state()).toHaveTextContent('expanded');

    await user.click(trigger());
    expect(root()).toHaveAttribute('data-state', 'collapsed');
    expect(root()).toHaveAttribute('data-collapsible', 'icon');
    expect(state()).toHaveTextContent('collapsed');

    await user.click(trigger());
    expect(root()).toHaveAttribute('data-state', 'expanded');
  });

  it('names its trigger, and keeps its content in the panel', async () => {
    await render(page(), { imports });
    expect(trigger()).toHaveAccessibleName('Toggle Sidebar');
    expect(trigger()).toHaveAttribute('type', 'button');
    const panel = document.querySelector('[data-slot="sidebar-inner"]')!;
    expect(panel).toContainElement(screen.getByRole('link', { name: 'Inbox' }));
    expect(document.querySelector('[data-slot="sidebar-container"]')).toHaveAttribute('data-side', 'left');
  });

  it('remembers the state in a cookie', async () => {
    const user = userEvent.setup();
    await render(page(), { imports });
    expect(cookie()).toBeUndefined();
    await user.click(trigger());
    expect(cookie()).toBe(`${SIDEBAR_COOKIE_NAME}=false`);
    await user.click(trigger());
    expect(cookie()).toBe(`${SIDEBAR_COOKIE_NAME}=true`);
  });

  it('toggles with Control+B from anywhere on the page', async () => {
    const user = userEvent.setup();
    const changes: string[] = [];
    await render(page('(beforeOpenChange)="log($event)"'), {
      imports,
      componentProperties: { log: (change: SidebarOpenChange) => changes.push(`${change.value} ${change.reason}`) },
    });
    await user.keyboard('{Control>}b{/Control}');
    expect(root()).toHaveAttribute('data-state', 'collapsed');
    await user.keyboard('{Control>}b{/Control}');
    expect(root()).toHaveAttribute('data-state', 'expanded');
    await user.keyboard('b');
    expect(root()).toHaveAttribute('data-state', 'expanded');
    expect(changes).toEqual(['false shortcut', 'true shortcut']);
  });

  // shadcn's provider toggles on `metaKey || ctrlKey` with B, on every platform.
  it('toggles once per press of Meta+B or Control+B, and logs no warning', async () => {
    const user = userEvent.setup();
    const warn = vi.spyOn(console, 'warn');
    const changes: string[] = [];
    await render(page('(beforeOpenChange)="log($event)"'), {
      imports,
      componentProperties: { log: (change: SidebarOpenChange) => changes.push(`${change.value} ${change.reason}`) },
    });
    await user.keyboard('{Meta>}b{/Meta}');
    expect(root()).toHaveAttribute('data-state', 'collapsed');
    await user.keyboard('{Control>}b{/Control}');
    expect(root()).toHaveAttribute('data-state', 'expanded');
    expect(changes).toEqual(['false shortcut', 'true shortcut']);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  // As in shadcn, where each provider listens on the window: the keys toggle every provider on the
  // page. A page shortcut registered twice runs only the newest, so the providers share one.
  it('toggles every provider on the page with one press, and logs no warning', async () => {
    const user = userEvent.setup();
    const warn = vi.spyOn(console, 'warn');
    await render(`${page()}${page('', 'collapsible="offcanvas"')}`, { imports });
    const roots = () => [...document.querySelectorAll('[data-slot="sidebar"]')].map((el) => el.getAttribute('data-state'));
    expect(roots()).toEqual(['expanded', 'expanded']);
    await user.keyboard('{Control>}b{/Control}');
    expect(roots()).toEqual(['collapsed', 'collapsed']);
    await user.keyboard('{Control>}b{/Control}');
    expect(roots()).toEqual(['expanded', 'expanded']);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('toggles from its rail, which stays out of the tab order', async () => {
    const user = userEvent.setup();
    await render(page(), { imports });
    expect(rail()).toHaveAccessibleName('Toggle Sidebar');
    expect(rail()).toHaveAttribute('tabindex', '-1');
    await user.tab();
    expect(screen.getByRole('link', { name: 'Inbox' })).toHaveFocus();
    await user.tab();
    expect(trigger()).toHaveFocus();
    await user.click(rail());
    expect(root()).toHaveAttribute('data-state', 'collapsed');
  });

  it('starts collapsed with `defaultOpen` off', async () => {
    await render(page('[defaultOpen]="false"'), { imports });
    expect(root()).toHaveAttribute('data-state', 'collapsed');
    expect(root()).toHaveAttribute('data-collapsible', 'icon');
  });

  it('follows a controlled `open`, and asks for each change', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    const { rerender } = await render(page('[open]="open" (openChange)="change($event)"'), {
      imports,
      componentProperties: { open: true, change },
    });
    await user.click(trigger());
    expect(change).toHaveBeenLastCalledWith(false);
    expect(root()).toHaveAttribute('data-state', 'expanded');
    await rerender({ componentProperties: { open: false, change } });
    expect(root()).toHaveAttribute('data-state', 'collapsed');
  });

  it('keeps its state when a listener cancels the change', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    await render(page('(beforeOpenChange)="$event.cancel()" (openChange)="change($event)"'), {
      imports,
      componentProperties: { change },
    });
    await user.click(trigger());
    expect(root()).toHaveAttribute('data-state', 'expanded');
    expect(change).not.toHaveBeenCalled();
  });

  it('sets the side, variant and collapsible hooks its classes read', async () => {
    await render(page('[defaultOpen]="false"', 'side="right" variant="floating"'), { imports });
    expect(root()).toHaveAttribute('data-side', 'right');
    expect(root()).toHaveAttribute('data-variant', 'floating');
    expect(root()).toHaveAttribute('data-collapsible', 'offcanvas');
    expect(document.querySelector('[data-slot="sidebar-container"]')).toHaveClass('p-2');
  });

  it('draws a fixed panel with `collapsible="none"`', async () => {
    const user = userEvent.setup();
    await render(page('', 'collapsible="none" class="border-e"'), { imports });
    expect(root()).not.toHaveAttribute('data-state');
    expect(root()).toHaveClass('bg-sidebar', 'w-(--sidebar-width)', 'border-e');
    expect(document.querySelector('[data-slot="sidebar-container"]')).toBeNull();
    expect(root()).toContainElement(screen.getByRole('link', { name: 'Inbox' }));
    await user.click(trigger());
    expect(root()).not.toHaveAttribute('data-state');
  });

  it('puts `class` on the host and `containerClass` on the fixed container', async () => {
    await render(page('', 'class="top-14" containerClass="top-14 h-[calc(100svh-3.5rem)]"'), { imports });
    expect(root()).toHaveClass('top-14', 'peer');
    const container = document.querySelector('[data-slot="sidebar-container"]');
    expect(container).toHaveClass('top-14', 'h-[calc(100svh-3.5rem)]');
    expect(container).not.toHaveClass('h-svh');
  });

  it('moves with motion tokens, not fixed durations', async () => {
    await render(page(), { imports });
    for (const slot of ['sidebar-gap', 'sidebar-container']) {
      const element = document.querySelector(`[data-slot="${slot}"]`)!;
      expect(element).toHaveClass('duration-motion-moderate', 'ease-motion-linear');
      expect(element.className).not.toMatch(/duration-\d|ease-linear/);
    }
  });

  describe('on a narrow viewport', () => {
    beforeEach(() => viewport(true));

    it('opens as a sheet from its trigger and closes with Escape', async () => {
      const user = userEvent.setup();
      await render(page(), { imports });
      expect(screen.queryByRole('dialog')).toBeNull();
      expect(root()).not.toHaveAttribute('data-state');

      await user.click(trigger());
      const sheet = await screen.findByRole('dialog', { name: 'Sidebar' });
      expect(sheet).toHaveAccessibleDescription('Displays the mobile sidebar.');
      expect(sheet).toHaveAttribute('data-mobile', 'true');
      expect(sheet).toHaveAttribute('data-side', 'left');
      expect(sheet).toContainElement(screen.getByRole('link', { name: 'Inbox' }));
      expect(screen.queryByRole('button', { name: 'Close' })).toBeNull();
      expect(cookie()).toBeUndefined();

      await user.keyboard('{Escape}');
      expect(screen.queryByRole('dialog')).toBeNull();
    });

    it('opens with Control+B, and leaves the shortcut alone while the sheet is open', async () => {
      const user = userEvent.setup();
      const change = vi.fn();
      await render(page('(openMobileChange)="change($event)"'), { imports, componentProperties: { change } });
      await user.keyboard('{Control>}b{/Control}');
      expect(await screen.findByRole('dialog', { name: 'Sidebar' })).toBeVisible();
      expect(change).toHaveBeenLastCalledWith(true);
      // ui-sdk pauses page shortcuts under a modal dialog.
      await user.keyboard('{Control>}b{/Control}');
      expect(screen.getByRole('dialog', { name: 'Sidebar' })).toBeVisible();
      expect(change).toHaveBeenCalledTimes(1);
    });
  });

  describe('its menu', () => {
    const menu = `
      <div t0SidebarProvider>
        <aside t0Sidebar aria-label="Workspace">
          <div t0SidebarHeader><input t0SidebarInput aria-label="Search" /></div>
          <div t0SidebarContent>
            <div t0SidebarGroup>
              <div t0SidebarGroupLabel>Projects</div>
              <button t0SidebarGroupAction aria-label="Add project" (action)="act('add')"></button>
              <div t0SidebarGroupContent>
                <ul t0SidebarMenu>
                  <li t0SidebarMenuItem>
                    <a t0SidebarMenuButton href="#design" isActive variant="outline" size="lg">Design</a>
                    <button t0SidebarMenuAction showOnHover aria-label="Design options" (action)="act('options')"></button>
                    <div t0SidebarMenuBadge>24</div>
                    <ul t0SidebarMenuSub>
                      <li t0SidebarMenuSubItem><a t0SidebarMenuSubButton href="#tokens" size="sm" isActive>Tokens</a></li>
                    </ul>
                  </li>
                  <li t0SidebarMenuItem><button t0SidebarMenuButton disabled (action)="act('sales')">Sales</button></li>
                  <li t0SidebarMenuItem><div t0SidebarMenuSkeleton showIcon></div></li>
                </ul>
              </div>
            </div>
            <div t0SidebarSeparator></div>
          </div>
          <div t0SidebarFooter>Signed in</div>
        </aside>
      </div>`;

    it('marks the active button, its size and its variant', async () => {
      await render(menu, { imports, componentProperties: { act: () => {} } });
      const design = screen.getByRole('link', { name: 'Design' });
      expect(design).toHaveAttribute('data-active');
      expect(design).toHaveAttribute('data-size', 'lg');
      expect(design).toHaveAttribute('data-sidebar', 'menu-button');
      expect(design).toHaveClass('h-12', 'bg-background');
      const tokens = screen.getByRole('link', { name: 'Tokens' });
      expect(tokens).toHaveAttribute('data-active');
      expect(tokens).toHaveAttribute('data-size', 'sm');
      expect(screen.getByText('24')).toHaveAttribute('data-slot', 'sidebar-menu-badge');
    });

    // A style can read where the icon of a button is: rhea's `cn-sidebar-menu-button` has
    // `has-[>svg:first-child]:ps-2.5` and `has-[>svg:last-child]:pe-2.5`. An icon here is the
    // `<svg>` the Lucide directive is on, with no element around it, so the selector finds it as
    // it does in shadcn's render. `:first-child` counts elements, so the text after it is no matter.
    it('holds an icon as the svg itself, a child of the button', async () => {
      await render(
        `<div t0SidebarProvider><aside t0Sidebar aria-label="Workspace"><ul t0SidebarMenu><li t0SidebarMenuItem>
          <a t0SidebarMenuButton href="#inbox"><svg lucidePanelLeft /> <span>Inbox</span></a>
        </li></ul></aside></div>`,
        { imports: [...imports, LucidePanelLeft] },
      );
      const inbox = screen.getByRole('link', { name: 'Inbox' });
      expect(inbox.firstElementChild?.tagName.toLowerCase()).toBe('svg');
      expect(inbox.querySelector(':scope > svg:first-child')).not.toBeNull();
    });

    it('presses its actions, and not a disabled button', async () => {
      const user = userEvent.setup();
      const act = vi.fn();
      await render(menu, { imports, componentProperties: { act } });
      await user.click(screen.getByRole('button', { name: 'Add project' }));
      await user.click(screen.getByRole('button', { name: 'Design options' }));
      const sales = screen.getByRole('button', { name: 'Sales' });
      expect(sales).toBeDisabled();
      await user.click(sales);
      expect(act.mock.calls).toEqual([['add'], ['options']]);
      expect(screen.getByRole('button', { name: 'Design options' })).toHaveClass('md:opacity-0');
    });

    it('takes text in its input, and draws a separator and a skeleton', async () => {
      const user = userEvent.setup();
      await render(menu, { imports, componentProperties: { act: () => {} } });
      const search = screen.getByRole('textbox', { name: 'Search' });
      await user.type(search, 'doc');
      expect(search).toHaveValue('doc');
      expect(search).toHaveClass('h-8', 'shadow-none');
      expect(document.querySelector('[data-sidebar="separator"]')).toHaveClass('mx-2', 'bg-sidebar-border');
      const skeleton = document.querySelector('[data-slot="sidebar-menu-skeleton"]')!;
      expect(skeleton.querySelector('[data-sidebar="menu-skeleton-icon"]')).not.toBeNull();
      const width = skeleton
        .querySelector<HTMLElement>('[data-sidebar="menu-skeleton-text"]')!
        .style.getPropertyValue('--skeleton-width');
      expect(Number.parseInt(width, 10)).toBeGreaterThanOrEqual(50);
      expect(Number.parseInt(width, 10)).toBeLessThan(90);
    });
  });

  describe('its highlight', () => {
    const highlighted = (highlight = '<li t0SidebarMenuHighlight></li>', menu = '') => `
      <div t0SidebarProvider>
        <aside t0Sidebar aria-label="Mail" collapsible="none">
          <ul t0SidebarMenu ${menu}>
            ${highlight}
            <li t0SidebarMenuItem><a t0SidebarMenuButton href="#inbox" [isActive]="open() === 'inbox'">Inbox</a></li>
            <li t0SidebarMenuItem>
              <button data-sidebar="menu-button" [class]="look" [attr.data-active]="open() === 'folders' ? '' : null">Folders</button>
              <ul t0SidebarMenuSub ${menu}>
                ${highlight}
                <li t0SidebarMenuSubItem><a t0SidebarMenuSubButton href="#bills" [isActive]="open() === 'bills'">Bills</a></li>
              </ul>
            </li>
            <li t0SidebarMenuItem><button t0SidebarMenuButton disabled>Trash</button></li>
          </ul>
        </aside>
      </div>`;
    const draw = async (template: string, first = 'inbox') => {
      const open = signal(first);
      const { fixture } = await render(template, { imports, componentProperties: { open, look: sidebarMenuButtonVariants() } });
      const go = async (to: string) => {
        open.set(to);
        await fixture.whenStable();
      };
      return go;
    };
    /** The buttons a highlight is behind. */
    const targets = () => [...document.querySelectorAll('[data-highlight-target]')].map((button) => button.textContent?.trim());
    const highlights = () => [...document.querySelectorAll<HTMLElement>('[data-slot="sidebar-menu-highlight"]')];

    it('writes nothing for a highlight the menu does not have', async () => {
      await draw(highlighted(''));
      expect(document.querySelector('[data-highlight]')).toBeNull();
      expect(targets()).toEqual([]);
    });

    it('is behind the active button, also one that is a trigger, and drops its background', async () => {
      const go = await draw(highlighted());
      expect(targets()).toEqual(['Inbox']);
      expect(screen.getByRole('link', { name: 'Inbox' })).toHaveClass('data-highlight-target:data-active:not-hover:bg-transparent');
      await go('folders');
      expect(targets()).toEqual(['Folders']);
      expect(screen.getByRole('button', { name: 'Folders' })).toHaveClass('data-highlight-target:data-active:not-hover:bg-transparent');
      await go('nothing');
      expect(targets()).toEqual([]);
      expect(highlights()[0]).toHaveAttribute('data-hidden');
    });

    it('leaves the buttons of a sub menu to the highlight of the sub menu', async () => {
      const go = await draw(highlighted());
      await go('bills');
      expect(targets()).toEqual(['Bills']);
      const [outer, inner] = highlights();
      expect(outer).toHaveAttribute('data-hidden');
      expect(inner).toHaveAttribute('data-visible');
      expect(inner).not.toHaveAttribute('data-hidden');
    });

    it('follows the mouse and the focus with `highlight="hover"`, and no disabled button', async () => {
      const user = userEvent.setup();
      await draw(highlighted(undefined, 'highlight="hover"'));
      expect(targets()).toEqual([]);
      await user.hover(screen.getByRole('button', { name: 'Folders' }));
      expect(targets()).toEqual(['Folders']);
      await user.hover(document.body);
      expect(targets()).toEqual([]);
      await user.tab();
      expect(targets()).toEqual(['Inbox']);
      screen.getByRole('link', { name: 'Bills' }).focus();
      expect(targets()).toContain('Bills');
    });

    it('is a list item that assistive tech and an agent do not see, and takes a user class', async () => {
      await draw(highlighted('<li t0SidebarMenuHighlight class="bg-primary"></li>'));
      expect(highlights()[0]).toHaveAttribute('aria-hidden', 'true');
      expect(highlights()[0]).toHaveClass('bg-primary', '-z-10', 'motion-indicator');
      expect(highlights()[0]).not.toHaveClass('bg-sidebar-accent');
      expect(within(document.querySelector<HTMLElement>('[data-slot="sidebar-menu"]')!).getAllByRole('listitem')).toHaveLength(4);
      expect(agentEntries(agent).map((entry) => entry.label)).toEqual(['Inbox', 'Bills', 'Trash']);
    });
  });

  it('lets an agent find the sidebar by name, and collapse and expand it', async () => {
    const changes: string[] = [];
    await render(page('(beforeOpenChange)="log($event)"'), {
      imports,
      componentProperties: {
        log: (change: SidebarOpenChange) => changes.push(`${change.value} ${change.reason} ${change.source}`),
      },
    });
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    // The rail is hidden from an agent, so "Toggle Sidebar" names the trigger alone.
    expect(entries.map((entry) => [entry.component, entry.label, entry.actions])).toEqual([
      ['sidebar', 'Main navigation', ['setExpanded', 'toggle']],
      ['button', 'Inbox', ['press']],
      ['button', 'Toggle Sidebar', ['press']],
    ]);
    expect(entries[0]!['expanded']).toBe(true);

    const toggled = await agent.act({ steps: [{ ref: 'Main navigation', action: 'toggle' }] });
    expect(toggled.ok, toggled.error?.message).toBe(true);
    expect(root()).toHaveAttribute('data-state', 'collapsed');
    expect(cookie()).toBe(`${SIDEBAR_COOKIE_NAME}=false`);

    const pressed = await agent.act({ steps: [{ ref: 'Toggle Sidebar', action: 'press' }] });
    expect(pressed.ok, pressed.error?.message).toBe(true);
    expect(root()).toHaveAttribute('data-state', 'expanded');

    const set = await agent.act({ steps: [{ ref: 'Main navigation', action: 'setExpanded', args: [false] }] });
    expect(set.ok, set.error?.message).toBe(true);
    expect(root()).toHaveAttribute('data-state', 'collapsed');

    expect(changes).toEqual(['false imperative agent', 'true trigger-press agent', 'false imperative agent']);
  });

  it('offers an agent nothing to collapse with `collapsible="none"`, and leaves its state to Control+B and the trigger', async () => {
    const user = userEvent.setup();
    const changes: string[] = [];
    await render(page('(beforeOpenChange)="log($event)"', 'collapsible="none"'), {
      imports,
      componentProperties: { log: (change: SidebarOpenChange) => changes.push(`${change.value} ${change.reason}`) },
    });
    expect(agentEntries(agent).map((entry) => [entry.component, entry.label, entry.actions])).toEqual([
      ['button', 'Inbox', ['press']],
      ['button', 'Toggle Sidebar', ['press']],
    ]);
    const toggled = await agent.act({ steps: [{ ref: 'Main navigation', action: 'toggle' }] });
    expect(toggled.ok).toBe(false);
    await user.keyboard('{Control>}b{/Control}');
    await user.click(trigger());
    expect(state()).toHaveTextContent('expanded');
    expect(cookie()).toBeUndefined();
    expect(changes).toEqual([]);
  });

  it('shows an agent the sheet in place of the sidebar on a narrow viewport', async () => {
    viewport(true);
    await render(page(), { imports });
    const opened = await agent.act({ steps: [{ ref: 'Toggle Sidebar', action: 'press' }] });
    expect(opened.ok, opened.error?.message).toBe(true);
    expect(await screen.findByRole('dialog', { name: 'Sidebar' })).toBeVisible();
    const kinds = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component))
      .map((entry) => [entry.component, entry.label]);
    expect(kinds).toContainEqual(['dialog', 'Sidebar']);
    expect(kinds).not.toContainEqual(['sidebar', 'Main navigation']);
  });
});

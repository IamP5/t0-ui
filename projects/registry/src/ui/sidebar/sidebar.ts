import { NgTemplateOutlet } from '@angular/common';
import { Component, Directive, booleanAttribute, computed, contentChildren, forwardRef, inject, input, output } from '@angular/core';
import { LucidePanelLeft } from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Input as InputPrimitive } from '@ui-sdk/angular/input';
import { usePart, usePrimitive } from '@ui-sdk/angular/primitive';
import { Separator as SeparatorPrimitive } from '@ui-sdk/angular/separator';
import { createChange, definePrimitive, type ChangeDetails } from '@ui-sdk/core';
import { registerShortcut } from '@ui-sdk/core/shortcuts';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { inputClasses } from '@/components/ui/input/input';
import {
  Sheet,
  SheetBackdrop,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
} from '@/components/ui/sheet/sheet';
import { Skeleton } from '@/components/ui/skeleton/skeleton';
import { FormTouch } from '@/lib/form-touch';
import { Highlight, HighlightIndicator, provideHighlight } from '@/lib/highlight';
import { injectIsMobile } from '@/lib/use-mobile';
import { cn, override } from '@/lib/utils';

export const SIDEBAR_COOKIE_NAME = 'sidebar_state';
const SIDEBAR_COOKIE_MAX_AGE = 60 * 60 * 24 * 7;
export const SIDEBAR_KEYBOARD_SHORTCUT = 'mod+b';

export type SidebarSide = 'left' | 'right';
export type SidebarVariant = 'sidebar' | 'floating' | 'inset';
export type SidebarCollapsible = 'offcanvas' | 'icon' | 'none';
export type SidebarState = 'expanded' | 'collapsed';
export type SidebarOpenChangeReason = 'trigger-press' | 'shortcut' | 'imperative';
export type SidebarOpenChange = ChangeDetails<string> & { value: boolean };

interface SidebarOptions {
  expanded?: boolean;
  defaultExpanded?: boolean;
  mobile?: boolean;
  fixed?: boolean;
  onExpandedChange?: (expanded: boolean, details: ChangeDetails<SidebarOpenChangeReason>) => void;
  onOpenMobileChange?: (open: boolean, details: ChangeDetails<string>) => void;
}

interface SidebarRootProps {
  side?: SidebarSide;
  variant?: SidebarVariant;
  collapsible?: SidebarCollapsible;
}

export interface SidebarProviderState {
  state: SidebarState;
  open: boolean;
  openMobile: boolean;
  isMobile: boolean;
}

// shadcn's provider listens on the window for B with `metaKey || ctrlKey`, on every platform, so one
// press toggles every provider on the page. ui-sdk's registry runs only the newest of two shortcuts
// with the same keys, and warns, so the providers share one registration.
const SHORTCUT_KEYS = `${SIDEBAR_KEYBOARD_SHORTCUT} meta+b ctrl+b`;
const toggles = new Set<(event: KeyboardEvent) => void>();
let unregisterShortcut: (() => void) | undefined;

function shareShortcut(toggle: (event: KeyboardEvent) => void): () => void {
  toggles.add(toggle);
  unregisterShortcut ??= registerShortcut(SHORTCUT_KEYS, (event) => toggles.forEach((each) => each(event)), {
    description: 'Toggle Sidebar',
  });
  return () => {
    toggles.delete(toggle);
    if (toggles.size > 0) return;
    unregisterShortcut?.();
    unregisterShortcut = undefined;
  };
}

// ui-sdk ships no sidebar. This primitive holds the two states, one for the desktop panel and one
// for the mobile sheet, writes the cookie and owns the shortcut. The panel's state is `expanded` and
// not `open`: the agent bridge reads a component with `open` as a popup, and offers it a press on
// every button inside it. `fixed` is set while every sidebar of the provider has
// `collapsible="none"`: nothing can collapse, so `toggle` does nothing and an agent sees no entry.
export const sidebar = definePrimitive({
  name: 'sidebar',
  options: {
    expanded: 'boolean',
    defaultExpanded: 'boolean',
    mobile: 'boolean',
    fixed: 'boolean',
    onExpandedChange: 'callback',
    onOpenMobileChange: 'callback',
  },
  controlled: ['expanded'],
  state: (options: SidebarOptions) => ({
    expanded: options.expanded ?? options.defaultExpanded ?? true,
    openMobile: false,
    mobile: options.mobile ?? false,
    fixed: options.fixed ?? false,
  }),
  sync: (options) => ({
    ...(options.expanded === undefined ? {} : { expanded: options.expanded }),
    mobile: options.mobile ?? false,
    fixed: options.fixed ?? false,
  }),
  api: (context) => {
    const change = createChange(context);
    const setExpanded = (expanded: boolean, event?: Event, reason: SidebarOpenChangeReason = 'imperative') => {
      if (typeof expanded !== 'boolean') {
        throw new Error(`setExpanded takes true or false, not ${JSON.stringify(expanded)}.`);
      }
      const result = change('expanded', expanded, { reason, event });
      const page = context.element('wrapper')?.ownerDocument;
      if (page) page.cookie = `${SIDEBAR_COOKIE_NAME}=${expanded}; path=/; max-age=${SIDEBAR_COOKIE_MAX_AGE}`;
      return result;
    };
    const setOpenMobile = (open: boolean, details?: { reason?: string; event?: Event }) =>
      change('openMobile', open, { reason: details?.reason ?? 'imperative', event: details?.event });
    return {
      setExpanded,
      setOpenMobile,
      toggle(event?: Event, reason: SidebarOpenChangeReason = 'imperative') {
        const state = context.store.get();
        if (state.fixed) return undefined;
        return state.mobile
          ? setOpenMobile(!state.openMobile, { reason, event })
          : setExpanded(!state.expanded, event, reason);
      },
    };
  },
  slots: (slot) => ({
    wrapper: slot<object, SidebarProviderState>({
      state: (state) => ({
        state: state.expanded ? 'expanded' : 'collapsed',
        open: state.expanded,
        openMobile: state.openMobile,
        isMobile: state.mobile,
      }),
      bind: (_el, part) => shareShortcut((event) => part.api.toggle(event, 'shortcut')),
    }),
    root: slot<SidebarRootProps>({
      props: { side: 'string', variant: 'string', collapsible: 'string' },
      attrs: (state, part) => {
        const { side = 'left', variant = 'sidebar', collapsible = 'offcanvas' } = part.props;
        if (collapsible === 'none' || state.mobile) return {};
        return {
          'data-state': state.expanded ? 'expanded' : 'collapsed',
          'data-collapsible': state.expanded ? '' : collapsible,
          'data-variant': variant,
          'data-side': side,
        };
      },
    }),
  }),
  agent: { actions: ['setExpanded', 'toggle'], shown: (state) => !state.mobile && !state.fixed },
});

@Directive({
  selector: '[t0SidebarProvider]',
  exportAs: 't0SidebarProvider',
  host: {
    '[style.--sidebar-width]': '"16rem"',
    '[style.--sidebar-width-icon]': '"3rem"',
    '[class]': 'classes()',
  },
})
export class SidebarProvider {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly open = input<boolean>();
  readonly defaultOpen = input<boolean>();
  readonly openChange = output<boolean>();
  readonly beforeOpenChange = output<SidebarOpenChange>();
  readonly openMobileChange = output<boolean>();

  readonly isMobile = injectIsMobile();
  private readonly sidebars = contentChildren(forwardRef(() => Sidebar), { descendants: true });

  readonly handle = usePrimitive(sidebar, () => ({
    expanded: this.open(),
    defaultExpanded: this.defaultOpen(),
    mobile: this.isMobile(),
    fixed: this.sidebars().length > 0 && this.sidebars().every((each) => each.collapsible() === 'none'),
    onExpandedChange: (open, details) => {
      this.beforeOpenChange.emit({ ...details, value: open });
      if (!details.canceled) this.openChange.emit(open);
    },
    onOpenMobileChange: (open, details) => {
      if (!details.canceled) this.openMobileChange.emit(open);
    },
  }));
  /** What shadcn's `useSidebar()` returns: `state`, `open`, `openMobile` and `isMobile`. */
  readonly state = usePart(this.handle, 'wrapper').state;

  protected readonly classes = computed(() =>
    override('group/sidebar-wrapper flex min-h-svh w-full has-data-[variant=inset]:bg-sidebar', this.userClass()),
  );

  setOpen(open: boolean): void {
    this.handle.api.setExpanded(open);
  }

  setOpenMobile(open: boolean): void {
    this.handle.api.setOpenMobile(open);
  }

  toggle(): void {
    this.handle.api.toggle();
  }
}

// One host for shadcn's three forms. `collapsible="none"` draws the panel on the host. On a narrow
// viewport the host only holds the sheet. Otherwise the host is the outer element, and it draws the
// gap and the fixed container inside it.
@Component({
  selector: '[t0Sidebar]',
  exportAs: 't0Sidebar',
  imports: [NgTemplateOutlet, Sheet, SheetBackdrop, SheetContent, SheetDescription, SheetHeader, SheetTitle],
  host: { '[class]': 'classes()' },
  template: `
    <ng-template #content><ng-content /></ng-template>
    @if (collapsible() === 'none') {
      <ng-container [ngTemplateOutlet]="content" />
    } @else if (provider.state().isMobile) {
      <ng-container
        t0Sheet
        [open]="provider.state().openMobile"
        (beforeOpenChange)="provider.handle.api.setOpenMobile($event.value, $event)"
      >
        <div t0SheetBackdrop></div>
        <div
          t0SheetContent
          data-sidebar="sidebar"
          data-mobile="true"
          [side]="side()"
          [showCloseButton]="false"
          [style.--sidebar-width]="'18rem'"
          [class]="sheetClasses"
        >
          <div t0SheetHeader class="sr-only">
            <h2 t0SheetTitle>Sidebar</h2>
            <p t0SheetDescription>Displays the mobile sidebar.</p>
          </div>
          <div class="flex h-full w-full flex-col"><ng-container [ngTemplateOutlet]="content" /></div>
        </div>
      </ng-container>
    } @else {
      <div data-slot="sidebar-gap" [class]="gapClasses()"></div>
      <div data-slot="sidebar-container" [attr.data-side]="side()" [class]="containerClasses()">
        <div data-sidebar="sidebar" data-slot="sidebar-inner" [class]="innerClasses">
          <ng-container [ngTemplateOutlet]="content" />
        </div>
      </div>
    }
  `,
})
export class Sidebar {
  readonly side = input<SidebarSide>('left');
  readonly variant = input<SidebarVariant>('sidebar');
  readonly collapsible = input<SidebarCollapsible>('offcanvas');
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly containerClass = input<ClassValue>('');

  protected readonly provider = inject(SidebarProvider);

  constructor() {
    usePart(this.provider.handle, 'root', () => ({
      side: this.side(),
      variant: this.variant(),
      collapsible: this.collapsible(),
    }));
  }

  protected readonly sheetClasses = 'w-(--sidebar-width) bg-sidebar p-0 text-sidebar-foreground [&>button]:hidden';
  protected readonly innerClasses =
    'cn-sidebar-inner flex size-full flex-col';

  protected readonly classes = computed(() => {
    if (this.collapsible() === 'none') {
      return override('flex h-full w-(--sidebar-width) flex-col bg-sidebar text-sidebar-foreground', this.userClass());
    }
    return this.provider.state().isMobile
      ? override('contents', this.userClass())
      : override('group peer hidden text-sidebar-foreground md:block', this.userClass());
  });
  protected readonly gapClasses = computed(() =>
    cn(
      'cn-sidebar-gap relative w-(--sidebar-width) bg-transparent duration-motion-moderate ease-motion-linear group-data-[collapsible=offcanvas]:w-0 group-data-[side=right]:rotate-180',
      this.variant() === 'floating' || this.variant() === 'inset'
        ? 'group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4)))]'
        : 'group-data-[collapsible=icon]:w-(--sidebar-width-icon)',
    ),
  );
  protected readonly containerClasses = computed(() =>
    override(
      cn(
        'fixed inset-y-0 z-10 hidden h-svh w-(--sidebar-width) transition-[left,right,width] duration-motion-moderate ease-motion-linear data-[side=left]:left-0 data-[side=left]:group-data-[collapsible=offcanvas]:left-[calc(var(--sidebar-width)*-1)] data-[side=right]:right-0 data-[side=right]:group-data-[collapsible=offcanvas]:right-[calc(var(--sidebar-width)*-1)] md:flex',
        this.variant() === 'floating' || this.variant() === 'inset'
          ? 'p-2 group-data-[collapsible=icon]:w-[calc(var(--sidebar-width-icon)+(--spacing(4))+2px)]'
          : 'group-data-[collapsible=icon]:w-(--sidebar-width-icon) group-data-[side=left]:border-e group-data-[side=right]:border-s',
      ),
      this.containerClass(),
    ),
  );
}

// The trigger is a ui-sdk Button, so an agent can press it. ui-sdk sets `data-slot="button"` on it.
@Component({
  selector: 'button[t0SidebarTrigger]',
  exportAs: 't0SidebarTrigger',
  imports: [LucidePanelLeft],
  hostDirectives: [
    {
      directive: ButtonPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'type', 'pendingAnnouncement', 'debug'],
      outputs: ['action'],
    },
  ],
  host: {
    'data-sidebar': 'trigger',
    '[attr.data-variant]': 'variant()',
    '[attr.data-size]': 'size()',
    '[class]': 'classes()',
  },
  template: `<svg lucidePanelLeft class="rtl:rotate-180" /><span class="sr-only">Toggle Sidebar</span>`,
})
export class SidebarTrigger {
  readonly variant = input<ButtonVariant>('ghost');
  readonly size = input<ButtonSize>('icon-sm');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ButtonPrimitive).state;

  protected readonly classes = computed(() =>
    override(buttonVariants({ variant: this.variant(), size: this.size() }), this.userClass()),
  );

  constructor() {
    const { api } = inject(SidebarProvider).handle;
    inject(ButtonPrimitive).action.subscribe(() => api.toggle(undefined, 'trigger-press'));
  }
}

// A pointer-only strip along the edge, out of the tab order. It is a ui-sdk Button of its own and
// not a part of the sidebar primitive, because `data-agent-hidden` on one part hides the whole
// component from an agent. An agent has the trigger and the sidebar itself, so the rail is hidden
// from it and the two names "Toggle Sidebar" do not collide.
@Directive({
  selector: 'button[t0SidebarRail]',
  hostDirectives: [
    {
      directive: ButtonPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'type', 'pendingAnnouncement', 'debug'],
      outputs: ['action'],
    },
  ],
  host: {
    'data-sidebar': 'rail',
    'data-agent-hidden': '',
    'aria-label': 'Toggle Sidebar',
    tabindex: '-1',
    title: 'Toggle Sidebar',
    '[class]': 'classes()',
  },
})
export class SidebarRail {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ButtonPrimitive).state;

  constructor() {
    const { api } = inject(SidebarProvider).handle;
    inject(ButtonPrimitive).action.subscribe(() => api.toggle(undefined, 'trigger-press'));
  }

  protected readonly classes = computed(() =>
    override(
      cn(
        'cn-sidebar-rail absolute inset-y-0 z-20 hidden w-4 transition-all ease-motion-linear group-data-[side=left]:-right-4 group-data-[side=right]:left-0 after:absolute after:inset-y-0 after:start-1/2 after:w-[2px] sm:flex ltr:-translate-x-1/2 rtl:-translate-x-1/2',
        'in-data-[side=left]:cursor-w-resize rtl:in-data-[side=left]:cursor-e-resize in-data-[side=right]:cursor-e-resize rtl:in-data-[side=right]:cursor-w-resize',
        '[[data-side=left][data-state=collapsed]_&]:cursor-e-resize rtl:[[data-side=left][data-state=collapsed]_&]:cursor-w-resize [[data-side=right][data-state=collapsed]_&]:cursor-w-resize rtl:[[data-side=right][data-state=collapsed]_&]:cursor-e-resize',
        'group-data-[collapsible=offcanvas]:translate-x-0 rtl:group-data-[collapsible=offcanvas]:-translate-x-0 group-data-[collapsible=offcanvas]:after:start-full hover:group-data-[collapsible=offcanvas]:bg-sidebar',
        '[[data-side=left][data-collapsible=offcanvas]_&]:-end-2',
        '[[data-side=right][data-collapsible=offcanvas]_&]:-start-2',
      ),
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0SidebarInset]',
  host: { 'data-slot': 'sidebar-inset', '[class]': 'classes()' },
})
export class SidebarInset {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-sidebar-inset relative flex w-full flex-1 flex-col',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: 'input[t0SidebarInput]',
  exportAs: 't0SidebarInput',
  hostDirectives: [
    {
      directive: InputPrimitive,
      inputs: ['value', 'defaultValue', 'disabled', 'readOnly', 'required', 'controller', 'debug'],
      outputs: ['valueChange', 'beforeValueChange'],
    },
    { directive: FormTouch, outputs: ['touch'] },
  ],
  host: { 'data-sidebar': 'input', '[class]': 'classes()' },
})
export class SidebarInput {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(InputPrimitive).state;

  protected readonly classes = computed(() =>
    override(cn(inputClasses, 'cn-sidebar-input'), this.userClass()),
  );
}

@Directive({
  selector: '[t0SidebarHeader]',
  host: { 'data-slot': 'sidebar-header', 'data-sidebar': 'header', '[class]': 'classes()' },
})
export class SidebarHeader {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('cn-sidebar-header flex flex-col', this.userClass()));
}

@Directive({
  selector: '[t0SidebarFooter]',
  host: { 'data-slot': 'sidebar-footer', 'data-sidebar': 'footer', '[class]': 'classes()' },
})
export class SidebarFooter {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('cn-sidebar-footer flex flex-col', this.userClass()));
}

@Directive({
  selector: '[t0SidebarSeparator]',
  hostDirectives: [{ directive: SeparatorPrimitive, inputs: ['orientation', 'decorative', 'debug'] }],
  host: { 'data-sidebar': 'separator', '[class]': 'classes()' },
})
export class SidebarSeparator {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      cn(
        'shrink-0 bg-border data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-full data-[orientation=vertical]:w-px data-[orientation=vertical]:self-stretch',
        'cn-sidebar-separator w-auto',
      ),
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0SidebarContent]',
  host: { 'data-slot': 'sidebar-content', 'data-sidebar': 'content', '[class]': 'classes()' },
})
export class SidebarContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-sidebar-content flex min-h-0 flex-1 flex-col overflow-auto group-data-[collapsible=icon]:overflow-hidden',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0SidebarGroup]',
  host: { 'data-slot': 'sidebar-group', 'data-sidebar': 'group', '[class]': 'classes()' },
})
export class SidebarGroup {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('cn-sidebar-group relative flex w-full min-w-0 flex-col', this.userClass()),
  );
}

@Directive({
  selector: '[t0SidebarGroupLabel]',
  host: { 'data-slot': 'sidebar-group-label', 'data-sidebar': 'group-label', '[class]': 'classes()' },
})
export class SidebarGroupLabel {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-sidebar-group-label flex shrink-0 items-center outline-hidden [&>svg]:shrink-0',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: 'button[t0SidebarGroupAction], a[t0SidebarGroupAction]',
  hostDirectives: [
    {
      directive: ButtonPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'type', 'pendingAnnouncement', 'debug'],
      outputs: ['action'],
    },
  ],
  host: { 'data-sidebar': 'group-action', '[class]': 'classes()' },
})
export class SidebarGroupAction {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ButtonPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      'cn-sidebar-group-action flex aspect-square items-center justify-center outline-hidden transition-transform group-data-[collapsible=icon]:hidden after:absolute after:-inset-2 md:after:hidden [&>svg]:shrink-0',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0SidebarGroupContent]',
  host: { 'data-slot': 'sidebar-group-content', 'data-sidebar': 'group-content', '[class]': 'classes()' },
})
export class SidebarGroupContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('cn-sidebar-group-content w-full', this.userClass()));
}

// The items are found by name and not with `HighlightItem`, because a menu button can be the trigger of
// a menu or a collapsible. A sub menu is a highlight of its own: the one of the menu around it lies
// outside the collapsible panel, which could not clip it while the panel opens.
const MENU_HIGHLIGHT = provideHighlight({
  itemSelector: '[data-sidebar=menu-button], [data-sidebar=menu-sub-button]',
  stateSelector: '[data-active]',
});

@Directive({
  selector: '[t0SidebarMenu]',
  hostDirectives: [{ directive: Highlight, inputs: ['mode: highlight'] }],
  providers: [MENU_HIGHLIGHT],
  host: { 'data-slot': 'sidebar-menu', 'data-sidebar': 'menu', '[class]': 'classes()' },
})
export class SidebarMenu {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-sidebar-menu flex w-full min-w-0 flex-col data-highlight:relative data-highlight:isolate',
      this.userClass(),
    ),
  );
}

// Behind the active button, or with `highlight="hover"` on the menu behind the one the mouse or the
// focus is on. Every style fills both with the same color, so the part needs no name in the style
// files. In that mode it hides while the mouse or the focus is in a sub menu, unless the button it is
// behind has the mouse.
@Directive({
  selector: '[t0SidebarMenuHighlight]',
  hostDirectives: [{ directive: HighlightIndicator, inputs: ['class'] }],
  host: { 'data-slot': 'sidebar-menu-highlight', 'data-sidebar': 'menu-highlight', '[class]': 'classes()' },
})
export class SidebarMenuHighlight {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  private readonly mode = inject(Highlight).mode;

  protected readonly classes = computed(() =>
    override(
      cn(
        '-z-10 bg-sidebar-accent has-[~*_[data-highlight-target][data-disabled]]:opacity-50',
        this.mode() === 'hover' &&
          'has-[~*_[data-sidebar=menu-sub]:is(:hover,:focus-within)]:not-has-[~*_[data-highlight-target]:hover:not([data-sidebar=menu-sub]_*)]:opacity-0',
      ),
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0SidebarMenuItem]',
  host: { 'data-slot': 'sidebar-menu-item', 'data-sidebar': 'menu-item', '[class]': 'classes()' },
})
export class SidebarMenuItem {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('group/menu-item relative', this.userClass()));
}

// With a highlight behind it a button drops its own background. The active one keeps it under the mouse,
// so that a press does not empty the button before the highlight arrives.
export const sidebarMenuButtonVariants = cva(
  'cn-sidebar-menu-button peer/menu-button group/menu-button flex w-full items-center overflow-hidden outline-hidden data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:size-4 [&_svg]:shrink-0 [&>span:last-child]:truncate data-highlight-target:not-data-active:bg-transparent data-highlight-target:not-data-active:text-sidebar-accent-foreground data-highlight-target:data-active:not-hover:bg-transparent',
  {
    variants: {
      variant: {
        default: 'cn-sidebar-menu-button-variant-default',
        outline:
          'cn-sidebar-menu-button-variant-outline',
      },
      size: {
        default: 'cn-sidebar-menu-button-size-default',
        sm: 'cn-sidebar-menu-button-size-sm',
        lg: 'cn-sidebar-menu-button-size-lg',
      },
    },
    defaultVariants: {
      variant: 'default',
      size: 'default',
    },
  },
);

export type SidebarMenuButtonVariants = VariantProps<typeof sidebarMenuButtonVariants>;
export type SidebarMenuButtonVariant = NonNullable<SidebarMenuButtonVariants['variant']>;
export type SidebarMenuButtonSize = NonNullable<SidebarMenuButtonVariants['size']>;

// A menu button is a ui-sdk Button on a link or a button, so an agent can press it. ui-sdk sets
// `data-slot="button"` on it, so the classes that find it by name read `data-sidebar`. One element
// holds one ui-sdk part, so a menu button that opens a menu or a collapsible is that trigger with
// `sidebarMenuButtonVariants()` as its class and `data-sidebar="menu-button"`.
@Directive({
  selector: 'button[t0SidebarMenuButton], a[t0SidebarMenuButton]',
  exportAs: 't0SidebarMenuButton',
  hostDirectives: [
    {
      directive: ButtonPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'type', 'pendingAnnouncement', 'debug'],
      outputs: ['action'],
    },
  ],
  host: {
    'data-sidebar': 'menu-button',
    '[attr.data-size]': 'size()',
    '[attr.data-active]': 'isActive() ? "" : null',
    '[class]': 'classes()',
  },
})
export class SidebarMenuButton {
  readonly isActive = input(false, { transform: booleanAttribute });
  readonly variant = input<SidebarMenuButtonVariant>('default');
  readonly size = input<SidebarMenuButtonSize>('default');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ButtonPrimitive).state;

  protected readonly classes = computed(() =>
    override(sidebarMenuButtonVariants({ variant: this.variant(), size: this.size() }), this.userClass()),
  );
}

// Exported for a trigger that takes the look of a menu action, as `sidebarMenuButtonVariants` is
// for a menu button: `[class]` takes `sidebarMenuActionClasses`, with `sidebarMenuActionHoverClasses`
// beside it for an action that shows on hover.
export const sidebarMenuActionClasses =
  'cn-sidebar-menu-action flex items-center justify-center outline-hidden transition-transform group-data-[collapsible=icon]:hidden after:absolute after:-inset-2 md:after:hidden [&>svg]:shrink-0';
export const sidebarMenuActionHoverClasses =
  'group-focus-within/menu-item:opacity-100 group-hover/menu-item:opacity-100 peer-data-active/menu-button:text-sidebar-accent-foreground aria-expanded:opacity-100 md:opacity-0';

@Directive({
  selector: 'button[t0SidebarMenuAction], a[t0SidebarMenuAction]',
  hostDirectives: [
    {
      directive: ButtonPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'type', 'pendingAnnouncement', 'debug'],
      outputs: ['action'],
    },
  ],
  host: { 'data-sidebar': 'menu-action', '[class]': 'classes()' },
})
export class SidebarMenuAction {
  readonly showOnHover = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ButtonPrimitive).state;

  protected readonly classes = computed(() =>
    override(cn(sidebarMenuActionClasses, this.showOnHover() && sidebarMenuActionHoverClasses), this.userClass()),
  );
}

@Directive({
  selector: '[t0SidebarMenuBadge]',
  host: { 'data-slot': 'sidebar-menu-badge', 'data-sidebar': 'menu-badge', '[class]': 'classes()' },
})
export class SidebarMenuBadge {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-sidebar-menu-badge flex items-center justify-center tabular-nums select-none group-data-[collapsible=icon]:hidden peer-[[data-highlight-target]:not([data-active])]/menu-button:text-sidebar-accent-foreground',
      this.userClass(),
    ),
  );
}

@Component({
  selector: '[t0SidebarMenuSkeleton]',
  imports: [Skeleton],
  host: { 'data-slot': 'sidebar-menu-skeleton', 'data-sidebar': 'menu-skeleton', '[class]': 'classes()' },
  template: `
    @if (showIcon()) {
      <div t0Skeleton data-sidebar="menu-skeleton-icon" class="cn-sidebar-menu-skeleton-icon"></div>
    }
    <div
      t0Skeleton
      data-sidebar="menu-skeleton-text"
      class="cn-sidebar-menu-skeleton-text max-w-(--skeleton-width) flex-1"
      [style.--skeleton-width]="width"
    ></div>
  `,
})
export class SidebarMenuSkeleton {
  readonly showIcon = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  // A width between 50% and 90%, picked once, so a list of skeletons looks like text.
  protected readonly width = `${Math.floor(Math.random() * 40) + 50}%`;

  protected readonly classes = computed(() =>
    override('cn-sidebar-menu-skeleton flex items-center', this.userClass()),
  );
}

// In a collapsible panel that moves its height, with `motion-collapse`, the sub menu also fades. Else its
// text is cut at the edge of the panel.
@Directive({
  selector: '[t0SidebarMenuSub]',
  hostDirectives: [{ directive: Highlight, inputs: ['mode: highlight'] }],
  providers: [MENU_HIGHLIGHT],
  host: { 'data-slot': 'sidebar-menu-sub', 'data-sidebar': 'menu-sub', '[class]': 'classes()' },
})
export class SidebarMenuSub {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-sidebar-menu-sub group/menu-sub flex min-w-0 flex-col data-highlight:relative data-highlight:isolate [.motion-collapse>&]:transition-opacity [.motion-collapse>&]:duration-motion-effects [.motion-collapse>&]:ease-motion-effects [.motion-collapse:is([data-starting-style],[data-ending-style])>&]:opacity-0',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0SidebarMenuSubItem]',
  host: { 'data-slot': 'sidebar-menu-sub-item', 'data-sidebar': 'menu-sub-item', '[class]': 'classes()' },
})
export class SidebarMenuSubItem {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('group/menu-sub-item relative', this.userClass()));
}

export type SidebarMenuSubButtonSize = 'sm' | 'md';

// `Highlight` reads a place without the transforms, so a button in a sub menu with a highlight has none.
@Directive({
  selector: 'a[t0SidebarMenuSubButton], button[t0SidebarMenuSubButton]',
  hostDirectives: [
    {
      directive: ButtonPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'type', 'pendingAnnouncement', 'debug'],
      outputs: ['action'],
    },
  ],
  host: {
    'data-sidebar': 'menu-sub-button',
    '[attr.data-size]': 'size()',
    '[attr.data-active]': 'isActive() ? "" : null',
    '[class]': 'classes()',
  },
})
export class SidebarMenuSubButton {
  readonly size = input<SidebarMenuSubButtonSize>('md');
  readonly isActive = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ButtonPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      'cn-sidebar-menu-sub-button flex min-w-0 -translate-x-px rtl:translate-x-px items-center overflow-hidden outline-hidden group-data-[collapsible=icon]:hidden data-disabled:pointer-events-none data-disabled:opacity-50 [&>span:last-child]:truncate [&>svg]:shrink-0 group-data-highlight/menu-sub:translate-x-0 data-highlight-target:not-data-active:bg-transparent data-highlight-target:not-data-active:text-sidebar-accent-foreground data-highlight-target:data-active:not-hover:bg-transparent',
      this.userClass(),
    ),
  );
}

// What must hold in every state the K4 explorer reaches, whatever the component. Each invariant
// reads the real DOM. A component adds its own in its spec with the same shape.
//
// jsdom has no layout, so "hidden" here means the `hidden` attribute, `inert` or
// `aria-hidden="true"` on the element or an ancestor. CSS that hides is not seen.

/** What an invariant is given after a step. `step` is undefined in the first state. */
export interface Check<Memo = unknown> {
  readonly body: HTMLElement;
  readonly step: string | undefined;
  /** What `before` returned just before the step ran. */
  readonly memo: Memo | undefined;
}

export interface Invariant<Memo = unknown> {
  readonly name: string;
  /** Reads what the invariant needs from the DOM before a step, such as which popup is open. */
  before?(body: HTMLElement): Memo;
  /** The violation in words, or `undefined` when the invariant holds. */
  check(check: Check<Memo>): string | undefined;
}

const REFERENCES = ['aria-controls', 'aria-labelledby', 'aria-describedby', 'aria-activedescendant', 'aria-owns'] as const;
const COMPOSITES = ['tablist', 'radiogroup', 'menu', 'menubar', 'listbox', 'toolbar', 'tree', 'grid'] as const;
const ITEMS: Readonly<Record<string, string>> = {
  tablist: '[role=tab]',
  radiogroup: '[role=radio]',
  menu: '[role=menuitem],[role=menuitemcheckbox],[role=menuitemradio]',
  menubar: '[role=menuitem]',
  listbox: '[role=option]',
  toolbar: 'button,[role=button],a[href],input,[role=checkbox],[role=radio]',
  tree: '[role=treeitem]',
  grid: '[role=gridcell]',
};
const POPUPS = '[role=dialog],[role=alertdialog],[role=menu],[role=listbox],[role=tooltip]';
const KEY = /^press /;
const TAB = /^press (Shift\+)?Tab$/;

export const isHidden = (element: Element): boolean =>
  element.closest('[hidden],[inert],[aria-hidden="true"]') !== null;

/** How a reader would name an element: its data-slot or role, and its label or text. */
export function describe(element: Element | null): string {
  if (!element) return 'nothing';
  if (element === element.ownerDocument.body) return 'the page body';
  const kind = element.getAttribute('data-slot') ?? element.getAttribute('role') ?? element.tagName.toLowerCase();
  const label = element.getAttribute('aria-label') ?? (element.children.length === 0 ? element.textContent?.trim() : '') ?? '';
  return label ? `${kind} "${label.slice(0, 40)}"` : kind;
}

const open = (body: HTMLElement) => [...body.querySelectorAll(POPUPS)].filter((popup) => !isHidden(popup));

/**
 * A key press never drops focus to the page body: a keyboard user would be lost. Tab is left out,
 * because Tab past the last control leaves the page, which jsdom shows as focus on the body.
 * `focusStaysInTheModal` covers Tab while a modal is open.
 */
export const focusStaysOnAControl: Invariant<boolean> = {
  name: 'a key never drops focus to the page',
  before: (body) => body.ownerDocument.activeElement !== body,
  check: ({ body, step, memo }) =>
    step && KEY.test(step) && !TAB.test(step) && memo && body.ownerDocument.activeElement === body
      ? `after ${step}, focus is on the page body`
      : undefined,
};

/** Focus is never inside content that is hidden, inert or aria-hidden. */
export const focusIsNeverHidden: Invariant = {
  name: 'focus is never in hidden content',
  check: ({ body }) => {
    const active = body.ownerDocument.activeElement;
    return active && active !== body && isHidden(active)
      ? `focus is on ${describe(active)}, which is hidden, inert or aria-hidden`
      : undefined;
  },
};

/** While a modal popup is open, focus is inside it. */
export const focusStaysInTheModal: Invariant = {
  name: 'focus stays in the open modal',
  check: ({ body }) => {
    const modal = open(body).filter((popup) => popup.getAttribute('aria-modal') === 'true').at(-1);
    const active = body.ownerDocument.activeElement;
    return modal && active && !modal.contains(active)
      ? `${describe(modal)} is open and modal, and focus is on ${describe(active)} outside it`
      : undefined;
  },
};

/** `aria-expanded` and `data-open` on a trigger say whether the popup it controls is shown. */
export const expandedMatchesOpen: Invariant = {
  name: 'aria-expanded and data-open match the popup',
  check: ({ body }) => {
    for (const trigger of body.querySelectorAll('[aria-expanded]')) {
      if (isHidden(trigger)) continue;
      const expanded = trigger.getAttribute('aria-expanded') === 'true';
      if (expanded !== trigger.hasAttribute('data-open') && (expanded || trigger.hasAttribute('data-open')))
        return `${describe(trigger)} has aria-expanded="${expanded}" and ${trigger.hasAttribute('data-open') ? 'has' : 'lacks'} data-open`;
      const id = trigger.getAttribute('aria-controls');
      if (!id) {
        if (expanded) return `${describe(trigger)} has aria-expanded="true" and no aria-controls`;
        continue;
      }
      const target = id.split(/\s+/).map((part) => body.ownerDocument.getElementById(part)).find(Boolean);
      const shown = target !== undefined && target !== null && !isHidden(target);
      if (expanded !== shown)
        return `${describe(trigger)} has aria-expanded="${expanded}" and the popup it controls is ${shown ? 'shown' : 'not shown'}`;
    }
    return undefined;
  },
};

/** Every id an ARIA reference names is an element on the page. */
export const referencesAreLive: Invariant = {
  name: 'ARIA references point to live elements',
  check: ({ body }) => {
    for (const attribute of REFERENCES) {
      for (const element of body.querySelectorAll(`[${attribute}]`)) {
        if (isHidden(element)) continue;
        for (const id of (element.getAttribute(attribute) ?? '').split(/\s+/).filter(Boolean)) {
          if (!body.ownerDocument.getElementById(id))
            return `${describe(element)} has ${attribute}="${id}", and no element has that id`;
        }
      }
    }
    return undefined;
  },
};

/**
 * A composite widget is one Tab stop: one item has tabindex 0, or the widget tracks
 * aria-activedescendant. A natively disabled item is no stop: Tab skips it, though jsdom reports
 * `tabIndex` 0 for a disabled button with no tabindex attribute.
 */
export const oneTabStop: Invariant = {
  name: 'a composite has one tab stop',
  check: ({ body }) => {
    for (const role of COMPOSITES) {
      for (const composite of body.querySelectorAll(`[role=${role}]`)) {
        if (isHidden(composite)) continue;
        const items = [...composite.querySelectorAll(ITEMS[role]!)].filter(
          (item) => !isHidden(item) && item.closest(`[role=${role}]`) === composite,
        );
        if (items.length === 0) continue;
        const stops = items.filter((item) => !item.matches(':disabled') && (item as HTMLElement).tabIndex === 0);
        const tracked = composite.hasAttribute('aria-activedescendant') || (composite as HTMLElement).tabIndex === 0;
        if (stops.length > 1 || (stops.length === 0 && !tracked && !items.some((item) => item === body.ownerDocument.activeElement)))
          return `${describe(composite)} has ${stops.length} items with tabindex 0, expected one`;
      }
    }
    return undefined;
  },
};

const triggerOf = (body: HTMLElement, popup: Element) =>
  popup.id ? body.querySelector(`[aria-controls~="${popup.id}"]`) : null;

/**
 * When a key closes a popup, focus goes back to the trigger that controls it. Tab is held to this
 * only for a popup with `aria-modal="true"`, which traps focus. Tab out of any other popup, such as
 * a non-modal dialog or a listbox, closes it and moves on through the page.
 */
export const focusReturnsToTheTrigger: Invariant<{ popup: Element; trigger: Element | null; modal: boolean }[]> = {
  name: 'focus returns to the trigger on close',
  before: (body) =>
    open(body).map((popup) => ({
      popup,
      trigger: triggerOf(body, popup),
      modal: popup.getAttribute('aria-modal') === 'true',
    })),
  check: ({ body, step, memo }) => {
    if (!step || !KEY.test(step) || !memo) return undefined;
    const still = new Set(open(body));
    const closed = memo.filter((entry) => !still.has(entry.popup) && entry.popup.getAttribute('role') !== 'tooltip');
    // The innermost popup that closed decides where focus goes.
    const last = closed.at(-1);
    if (!last?.trigger || still.size > 0) return undefined;
    if (TAB.test(step) && !last.modal) return undefined;
    const active = body.ownerDocument.activeElement;
    return active === last.trigger
      ? undefined
      : `${step} closed ${describe(last.popup)}, and focus is on ${describe(active)}, not on ${describe(last.trigger)}`;
  },
};

const openMenus = (body: HTMLElement) => [...body.querySelectorAll('[role=menu]')].filter((menu) => !isHidden(menu));

/** While a menu is open, focus is in it or in a submenu, so its keys reach it. */
export const focusStaysInTheOpenMenu: Invariant = {
  name: 'focus stays in the open menu',
  check: ({ body }) => {
    const menus = openMenus(body);
    const active = body.ownerDocument.activeElement;
    return menus.length > 0 && !menus.some((menu) => menu.contains(active))
      ? `${describe(menus[0]!)} is open and focus is on ${describe(active)}, outside it, so no key reaches the menu`
      : undefined;
  },
};

/**
 * A key that closes every menu puts focus on the trigger of the outermost one. Escape and ArrowLeft
 * that close only a submenu put focus on the submenu's trigger. Tab is left out: it closes the
 * menus and moves on. A menu with no trigger that names it in `aria-controls` is not checked.
 */
export const aKeyThatClosesAMenuReturnsFocus: Invariant<{ menu: Element; trigger: Element | null }[]> = {
  name: 'a key that closes a menu returns focus to its trigger',
  before: (body) => openMenus(body).map((menu) => ({ menu, trigger: triggerOf(body, menu) })),
  check: ({ body, step, memo }) => {
    if (!step || !memo || !KEY.test(step) || TAB.test(step)) return undefined;
    const still = openMenus(body);
    const closed = memo.filter((entry) => !still.includes(entry.menu));
    // A key can close a submenu and its parent at once. The outermost one decides: its trigger is in no other menu that closed.
    const outer = closed.find((entry) => !closed.some((other) => other !== entry && other.menu.contains(entry.trigger)));
    if (!outer?.trigger) return undefined;
    // An arrow that moves off a submenu's trigger also closes the submenu, with focus on the new item.
    const dismissedSubmenu =
      (step === 'press Escape' || step === 'press ArrowLeft') && still.some((menu) => menu.contains(outer.trigger));
    if (still.length > 0 && !dismissedSubmenu) return undefined;
    const active = body.ownerDocument.activeElement;
    return active === outer.trigger
      ? undefined
      : `${step} closed ${describe(outer.menu)}, and focus is on ${describe(active)}, not on its trigger ${describe(outer.trigger)}`;
  },
};

/** The invariants that apply to any component. A spec passes these and adds its own. */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const COMMON: readonly Invariant<any>[] = [
  focusStaysOnAControl,
  focusIsNeverHidden,
  focusStaysInTheModal,
  expandedMatchesOpen,
  referencesAreLive,
  oneTabStop,
  focusReturnsToTheTrigger,
];

/**
 * The set for a popup menu, in place of `COMMON`: a dropdown menu, a context menu, a menubar's
 * menus. Two of the common invariants do not describe one. A menu is not a Tab stop: its items all
 * have tabindex -1, focus moves by script, and Tab closes it. And a key that closes a submenu and
 * its parent at once returns focus to the parent's trigger, not to the submenu's.
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
export const MENU: readonly Invariant<any>[] = [
  ...COMMON.filter((invariant) => invariant !== oneTabStop && invariant !== focusReturnsToTheTrigger),
  focusStaysInTheOpenMenu,
  aKeyThatClosesAMenuReturnsFocus,
];

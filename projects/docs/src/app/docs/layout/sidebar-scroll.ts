// Upstream's lib/docs-sidebar-scroll.ts and the layout effect of its DocsSidebar.
export const DOCS_SIDEBAR_SCROLL_STORAGE_KEY = 'docs-sidebar-scroll';

export interface SidebarScrollState {
  readonly pathname: string;
  readonly scrollTop: number;
}

export function readScrollState(storage: Pick<Storage, 'getItem'>): SidebarScrollState | null {
  try {
    const state: unknown = JSON.parse(storage.getItem(DOCS_SIDEBAR_SCROLL_STORAGE_KEY) ?? '');
    if (typeof state !== 'object' || state === null) return null;
    const { pathname, scrollTop } = state as Record<string, unknown>;
    return typeof pathname === 'string' && typeof scrollTop === 'number' ? { pathname, scrollTop } : null;
  } catch {
    return null;
  }
}

export function saveScrollState(storage: Pick<Storage, 'setItem'>, state: SidebarScrollState): void {
  try {
    storage.setItem(DOCS_SIDEBAR_SCROLL_STORAGE_KEY, JSON.stringify(state));
  } catch {
    // Storage can be full or blocked. The sidebar then opens at the active item.
  }
}

/** The active link with the longest route, since a section link also matches by prefix. Equal routes keep the one nearest the middle. */
export function activeItem(container: HTMLElement): HTMLElement | null {
  const center = container.getBoundingClientRect().top + container.clientHeight / 2;
  let active: HTMLElement | null = null;
  let activeLength = -1;
  let activeDistance = Infinity;
  for (const item of container.querySelectorAll<HTMLElement>('[data-active]')) {
    const length = item.getAttribute('href')?.length ?? 0;
    const rect = item.getBoundingClientRect();
    const distance = Math.abs(rect.top + rect.height / 2 - center);
    if (length > activeLength || (length === activeLength && distance < activeDistance)) {
      active = item;
      activeLength = length;
      activeDistance = distance;
    }
  }
  return active;
}

/** Puts the sidebar where it was on this page, or brings the active link to the middle when it is out of view. */
export function restoreSidebarScroll(container: HTMLElement, pathname: string, stored: SidebarScrollState | null): void {
  if (stored?.pathname === pathname) {
    container.scrollTop = stored.scrollTop;
    return;
  }
  const active = activeItem(container);
  if (!active) return;
  const box = container.getBoundingClientRect();
  const rect = active.getBoundingClientRect();
  if (rect.top < box.top || rect.bottom > box.bottom) {
    container.scrollTop += rect.top - box.top - (container.clientHeight - rect.height) / 2;
  }
}

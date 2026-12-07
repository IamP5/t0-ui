import { DOCS_SIDEBAR_SCROLL_STORAGE_KEY, activeItem, readScrollState, restoreSidebarScroll, saveScrollState } from './sidebar-scroll';

const rect = (top: number, height: number) => ({ top, height, bottom: top + height }) as DOMRect;

/** A scroller 400px tall at the top of the page, with one link for each `[href, top, active]`. jsdom lays nothing out, so the boxes are given. */
function scroller(links: readonly (readonly [href: string, top: number, active: boolean])[]): HTMLElement {
  const container = document.createElement('div');
  Object.defineProperty(container, 'clientHeight', { value: 400 });
  container.getBoundingClientRect = () => rect(0, 400);
  for (const [href, top, active] of links) {
    const link = document.createElement('a');
    link.setAttribute('href', href);
    if (active) link.setAttribute('data-active', '');
    link.getBoundingClientRect = () => rect(top, 30);
    container.append(link);
  }
  return container;
}

describe('the docs sidebar scroll', () => {
  beforeEach(() => sessionStorage.clear());

  it('reads back the state it saved', () => {
    saveScrollState(sessionStorage, { pathname: '/docs/cli', scrollTop: 120 });
    expect(readScrollState(sessionStorage)).toEqual({ pathname: '/docs/cli', scrollTop: 120 });
  });

  it('reads nothing from an empty, broken or foreign value', () => {
    expect(readScrollState(sessionStorage)).toBeNull();
    for (const value of ['{', 'null', '{"pathname":1,"scrollTop":"2"}']) {
      sessionStorage.setItem(DOCS_SIDEBAR_SCROLL_STORAGE_KEY, value);
      expect(readScrollState(sessionStorage)).toBeNull();
    }
  });

  it('does not throw when storage refuses the write', () => {
    const full = {
      setItem() {
        throw new DOMException('full', 'QuotaExceededError');
      },
    };
    expect(() => saveScrollState(full, { pathname: '/docs', scrollTop: 0 })).not.toThrow();
  });

  it('puts the sidebar where it was when the stored page is this page', () => {
    const container = scroller([['/docs/components/tooltip', 2000, true]]);
    restoreSidebarScroll(container, '/docs/components/tooltip', { pathname: '/docs/components/tooltip', scrollTop: 640 });
    expect(container.scrollTop).toBe(640);
  });

  it('brings an active link that is out of view to the middle on another page', () => {
    const container = scroller([['/docs/components/tooltip', 2000, true]]);
    restoreSidebarScroll(container, '/docs/components/tooltip', { pathname: '/docs/cli', scrollTop: 640 });
    expect(container.scrollTop).toBe(2000 - (400 - 30) / 2);
  });

  it('leaves the sidebar alone when the active link is in view, or when none is active', () => {
    const inView = scroller([['/docs/cli', 100, true]]);
    restoreSidebarScroll(inView, '/docs/cli', null);
    expect(inView.scrollTop).toBe(0);
    const none = scroller([['/docs/cli', 2000, false]]);
    restoreSidebarScroll(none, '/docs/nowhere', null);
    expect(none.scrollTop).toBe(0);
  });

  it('takes the active link with the longest route, and of equal routes the one nearest the middle', () => {
    const nested = scroller([
      ['/docs/components', 40, true],
      ['/docs/components/button', 900, true],
    ]);
    expect(activeItem(nested)?.getAttribute('href')).toBe('/docs/components/button');
    const twice = scroller([
      ['/docs/installation', 10, true],
      ['/docs/installation', 180, true],
    ]);
    expect(activeItem(twice)?.getBoundingClientRect().top).toBe(180);
  });
});

import { Component, PLATFORM_ID, provideZonelessChangeDetection, signal, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { InView, Stagger, StaggerItem } from './in-view';

const SCREEN = 800;
/** The bottom edge of the default margin. */
const EDGE = 720;

class ObserverStub {
  static all: ObserverStub[] = [];
  readonly targets = new Set<Element>();
  constructor(
    readonly callback: IntersectionObserverCallback,
    readonly options: IntersectionObserverInit,
  ) {
    ObserverStub.all.push(this);
  }
  observe = (el: Element) => void this.targets.add(el);
  unobserve = (el: Element) => void this.targets.delete(el);
  disconnect = () => this.targets.clear();
}

const DEFAULT = '0px 0px -10% 0px';
const watching = (el: Element) => ObserverStub.all.filter((observer) => observer.targets.has(el)).map((observer) => observer.options.rootMargin);

/** Puts the top of `el` at `top` and tells its observers, as a browser does after a scroll. */
function place(el: Element, top: number, { height = 100, left = 0, screen = SCREEN } = {}) {
  for (const observer of [...ObserverStub.all]) {
    if (!observer.targets.has(el)) continue;
    const edge = observer.options.rootMargin === DEFAULT ? EDGE : screen;
    observer.callback(
      [
        {
          target: el,
          isIntersecting: top <= edge && top + height >= 0 && left < window.innerWidth && left + 100 > 0,
          boundingClientRect: { top, left, bottom: top + height, right: left + 100 },
          rootBounds: { top: 0, bottom: edge },
        } as unknown as IntersectionObserverEntry,
      ],
      observer as unknown as IntersectionObserver,
    );
  }
}

const reveal = (el: Element) => el.getAttribute('data-reveal');

@Component({
  imports: [InView],
  template: `
    <div [style]="motion()">
      <p t0InView #first="t0InView" [once]="once()" [margin]="margin()"></p>
      @if (second()) {
        <p t0InView></p>
      }
    </div>
  `,
})
class Host {
  readonly motion = signal('');
  readonly once = signal(true);
  readonly margin = signal(DEFAULT);
  readonly second = signal(false);
  readonly view = viewChild.required<InView>('first');
}

async function render(set: (host: Host) => void = () => {}) {
  const fixture = TestBed.createComponent(Host);
  set(fixture.componentInstance);
  document.body.append(fixture.nativeElement);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  const view = fixture.componentInstance.view();
  const state = () => ({ inView: view.inView(), entered: view.entered() });
  return { fixture, host: fixture.componentInstance, state, el: fixture.nativeElement.querySelector('p') as HTMLElement };
}

const pageHeight = (height: number) => vi.spyOn(document.documentElement, 'scrollHeight', 'get').mockReturnValue(height);

beforeEach(() => {
  ObserverStub.all = [];
  vi.stubGlobal('IntersectionObserver', ObserverStub);
  vi.stubGlobal('innerHeight', SCREEN);
  pageHeight(5000);
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
});
afterEach(() => {
  TestBed.resetTestingModule();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

describe('InView', () => {
  it('never hides or starts a host that is in view at load', async () => {
    const { el, state } = await render();
    expect(state()).toEqual({ inView: false, entered: false });
    place(el, 100);
    expect(reveal(el)).toBeNull();
    expect(state()).toEqual({ inView: true, entered: false });
  });

  it('does not hide a host that is above the screen at load, and starts it when the page scrolls up', async () => {
    const { el, state } = await render();
    place(el, -500);
    expect(reveal(el)).toBeNull();
    place(el, 10);
    expect(reveal(el)).toBeNull();
    expect(state()).toEqual({ inView: true, entered: true });
  });

  it('says that the host waits while it has the attribute', async () => {
    const { el, host } = await render();
    const pending = () => [host.view().pending(), reveal(el)];
    expect(pending()).toEqual([false, null]);
    place(el, 2000);
    expect(pending()).toEqual([true, 'pending']);
    place(el, 100);
    expect(pending()).toEqual([false, 'shown']);
  });

  it('hides a host that is below the screen at load, and shows and starts it in view', async () => {
    const { el, state } = await render();
    place(el, 2000);
    expect(reveal(el)).toBe('pending');
    expect(state()).toEqual({ inView: false, entered: false });
    place(el, 750);
    expect(reveal(el)).toBe('pending');
    place(el, 700);
    expect(reveal(el)).toBe('shown');
    expect(state()).toEqual({ inView: true, entered: true });
  });

  // `innerHeight` counts a horizontal scrollbar that takes room, and the edge of the viewport does not.
  it.each([
    ['as the document measures it', 780],
    ['in a browser that rounds it', 0],
  ])('shows a host with a margin of 0px over a horizontal scrollbar, %s', async (_, clientHeight) => {
    vi.spyOn(document.documentElement, 'clientHeight', 'get').mockReturnValue(clientHeight);
    const { el, state } = await render((host) => host.margin.set('0px'));
    place(el, 2000, { screen: 780 });
    expect(reveal(el)).toBe('pending');
    place(el, 700, { screen: 780 });
    expect(reveal(el)).toBe('shown');
    expect(state()).toEqual({ inView: true, entered: true });
    expect(watching(el)).toEqual([]);
  });

  it('never hides or starts a host that is on the screen at load, under the shrunk edge', async () => {
    const { el, state } = await render();
    place(el, 750);
    expect(reveal(el)).toBeNull();
    expect(state()).toEqual({ inView: false, entered: false });
    place(el, 700);
    expect(state()).toEqual({ inView: true, entered: false });
  });

  it('starts a host that a horizontal scroller held off the screen', async () => {
    const { el, state } = await render();
    place(el, 750, { left: 5000 });
    expect(reveal(el)).toBeNull();
    place(el, 700);
    expect(state().entered).toBe(true);
  });

  it('shows a host at the end of the page, which cannot reach the shrunk edge', async () => {
    const { el, state } = await render();
    place(el, 2000, { height: 40 });
    expect(watching(el)).toEqual([DEFAULT, '0px']);
    // 10px of scroll are left, so the top stops at 780.
    pageHeight(SCREEN + 10);
    place(el, 790, { height: 10 });
    expect(reveal(el)).toBe('shown');
    expect(state()).toEqual({ inView: true, entered: true });
    expect(watching(el)).toEqual([]);
  });

  it('stops at the first view', async () => {
    const { el, state } = await render();
    place(el, 2000);
    place(el, 100);
    expect(watching(el)).toEqual([]);
    place(el, 2000);
    expect(state()).toEqual({ inView: true, entered: true });
  });

  it('follows every view with once off, and reveals once', async () => {
    const { el, state } = await render((host) => host.once.set(false));
    place(el, 100);
    expect(state()).toEqual({ inView: true, entered: false });
    place(el, -500);
    expect(state()).toEqual({ inView: false, entered: false });
    place(el, 100);
    expect(state()).toEqual({ inView: true, entered: true });
    place(el, 2000);
    expect(state()).toEqual({ inView: false, entered: false });
    expect(reveal(el)).toBeNull();
  });

  it('keeps a revealed host shown with once off', async () => {
    const { el } = await render((host) => host.once.set(false));
    place(el, 2000);
    place(el, 100);
    place(el, 2000);
    expect(reveal(el)).toBe('shown');
  });

  it.each([
    ['still', '--motion-movement: 0'],
    ['instant', '--motion-speed: 0'],
  ])('writes nothing while the motion is %s, and still answers', async (_, style) => {
    const { el, state } = await render((host) => host.motion.set(style));
    place(el, 2000);
    expect(reveal(el)).toBeNull();
    place(el, 100);
    expect(reveal(el)).toBeNull();
    expect(state()).toEqual({ inView: true, entered: true });
  });

  it('shows a pending host in view when the motion was turned off in between', async () => {
    const { el, host, fixture } = await render();
    place(el, 2000);
    host.motion.set('--motion-speed: 0');
    await fixture.whenStable();
    place(el, 100);
    expect(reveal(el)).toBe('shown');
  });

  it('hides through the attribute alone, so the print rule of motion.css shows the host on paper', async () => {
    const { el } = await render();
    place(el, 2000);
    expect(el.getAttributeNames().filter((name) => name !== 't0inview')).toEqual(['data-reveal']);
    expect(el.getAttribute('style')).toBeNull();
  });

  it('shares one observer per margin on the document, and drops it with the last host', async () => {
    const { el, host, fixture } = await render((host) => host.second.set(true));
    const other = fixture.nativeElement.querySelectorAll('p')[1] as Element;
    expect(ObserverStub.all).toHaveLength(1);
    expect(ObserverStub.all[0]!.options).toEqual({ root: document, rootMargin: DEFAULT });
    expect([...ObserverStub.all[0]!.targets]).toEqual([el, other]);

    host.margin.set('0px');
    await fixture.whenStable();
    expect(watching(el)).toEqual(['0px']);
    expect(watching(other)).toEqual([DEFAULT]);

    fixture.destroy();
    expect(ObserverStub.all.flatMap((observer) => [...observer.targets])).toEqual([]);
    await render();
    expect(ObserverStub.all).toHaveLength(3);
  });

  it('keeps what it knew when the margin changes', async () => {
    const { el, host, fixture, state } = await render();
    place(el, 2000);
    host.margin.set('0px');
    await fixture.whenStable();
    place(el, 790);
    expect(reveal(el)).toBe('shown');
    expect(state()).toEqual({ inView: true, entered: true });
  });

  it('is in view and shows its final state without IntersectionObserver', async () => {
    vi.stubGlobal('IntersectionObserver', undefined);
    const { el, state } = await render();
    expect(reveal(el)).toBeNull();
    expect(state()).toEqual({ inView: true, entered: false });
  });

  it('works without requestAnimationFrame', async () => {
    vi.stubGlobal('requestAnimationFrame', undefined);
    const { el } = await render();
    place(el, 2000);
    place(el, 100);
    expect(reveal(el)).toBe('shown');
  });

  it('observes nothing and writes nothing on the server', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    const { el, state } = await render();
    expect(ObserverStub.all).toEqual([]);
    expect(reveal(el)).toBeNull();
    expect(state()).toEqual({ inView: false, entered: false });
  });
});

@Component({ selector: 't0-inner', imports: [StaggerItem], template: '<b t0StaggerItem>inner</b>' })
class Inner {}

@Component({
  imports: [Stagger, StaggerItem, Inner],
  template: `
    <div t0Stagger [class.motion-stagger]="styled()">
      @if (title()) {
        <h2>Title</h2>
      }
      @for (name of names(); track name) {
        <i t0StaggerItem>{{ name }}</i>
      }
      @if (inner()) {
        <p><t0-inner /></p>
      }
      @if (nested()) {
        <div t0Stagger><u t0StaggerItem>nested</u></div>
      }
    </div>
  `,
})
class List {
  readonly styled = signal(false);
  readonly title = signal(false);
  readonly inner = signal(false);
  readonly nested = signal(false);
  readonly names = signal(['a', 'b', 'c']);
}

describe('Stagger', () => {
  async function list(set: (list: List) => void = () => {}) {
    const fixture = TestBed.createComponent(List);
    set(fixture.componentInstance);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    const items = () =>
      [...(fixture.nativeElement as HTMLElement).querySelectorAll<HTMLElement>('i, b, u')].map(
        (el) => `${el.textContent} ${el.style.getPropertyValue('--motion-index')}`.trim(),
      );
    return { fixture, list: fixture.componentInstance, items };
  }
  const siblingIndex = (supported: boolean) => vi.stubGlobal('CSS', { supports: () => supported });

  it('numbers the items in document order, and again after a move, an insert and a removal', async () => {
    const { fixture, list: host, items } = await list((host) => host.title.set(true));
    expect(items()).toEqual(['a 0', 'b 1', 'c 2']);
    host.names.set(['c', 'a', 'b']);
    await fixture.whenStable();
    expect(items()).toEqual(['c 0', 'a 1', 'b 2']);
    host.names.set(['d', 'c', 'b']);
    await fixture.whenStable();
    expect(items()).toEqual(['d 0', 'c 1', 'b 2']);
  });

  it('counts an item inside another component, and leaves the items of a nested group to it', async () => {
    const { items } = await list((host) => (host.inner.set(true), host.nested.set(true)));
    expect(items()).toEqual(['a 0', 'b 1', 'c 2', 'inner 3', 'nested 0']);
  });

  it('leaves the count to motion-stagger where the browser has sibling-index()', async () => {
    siblingIndex(true);
    const { fixture, list: host, items } = await list((host) => host.styled.set(true));
    expect(items()).toEqual(['a', 'b', 'c']);
    // Now an item is no child of the group, where the utility cannot count it.
    host.inner.set(true);
    await fixture.whenStable();
    expect(items()).toEqual(['a 0', 'b 1', 'c 2', 'inner 3']);
    host.inner.set(false);
    await fixture.whenStable();
    expect(items()).toEqual(['a', 'b', 'c']);
  });

  it('counts itself when sibling-index() would count something else too', async () => {
    siblingIndex(true);
    expect((await list((host) => (host.styled.set(true), host.title.set(true)))).items()).toEqual(['a 0', 'b 1', 'c 2']);
  });

  it('counts itself without motion-stagger, and without sibling-index()', async () => {
    siblingIndex(true);
    expect((await list()).items()).toEqual(['a 0', 'b 1', 'c 2']);
    siblingIndex(false);
    expect((await list((host) => host.styled.set(true))).items()).toEqual(['a 0', 'b 1', 'c 2']);
  });

  it('writes nothing on the server', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    expect((await list()).items()).toEqual(['a', 'b', 'c']);
  });

  it('works without requestAnimationFrame', async () => {
    vi.stubGlobal('requestAnimationFrame', undefined);
    expect((await list()).items()).toEqual(['a 0', 'b 1', 'c 2']);
  });
});

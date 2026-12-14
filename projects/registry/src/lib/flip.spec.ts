import { ApplicationRef, Component, PLATFORM_ID, provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { solveSpring } from '@ui-sdk/angular/gesture';

import { Flip, FlipItem, injectViewTransition, type ViewTransitionRunner } from './flip';
import { Presence } from './presence';

// jsdom has no layout, no ResizeObserver, no Element.animate and no view transitions. `page` stands
// in for the first: each item is as tall as `heights` says, under the items before it.

const ROW = 40;
/** The corner of the list in the page. A place is measured from the list, so it never shows in a result. */
const LIST = { x: 100, y: 300 };
const root = document.documentElement;

let page: { heights: Record<string, number>; list: typeof LIST; hidden: boolean; sheet: HTMLStyleElement };

interface FakeAnimation {
  element: Element;
  frames: { translate: string[] };
  options: KeyframeAnimationOptions;
  currentTime: number | null;
  playState: AnimationPlayState;
  cancel(): void;
}
let animations: FakeAnimation[];

class FakeObserver {
  static all: FakeObserver[] = [];
  readonly targets = new Set<Element>();
  connected = true;
  constructor(readonly callback: () => void) {
    FakeObserver.all.push(this);
  }
  observe(target: Element) {
    this.targets.add(target);
  }
  unobserve(target: Element) {
    this.targets.delete(target);
  }
  disconnect() {
    this.connected = false;
  }
}

const isItem = (element: Element) => element.matches('[data-item]');
const heightOf = (element: Element) => page.heights[element.textContent!.trim()] ?? ROW;

function offsetTop(this: HTMLElement): number {
  if (this.tagName === 'UL') return page.list.y;
  if (!isItem(this)) return 0;
  let top = 0;
  for (let before = this.previousElementSibling; before; before = before.previousElementSibling) top += heightOf(before);
  return top;
}

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  animations = [];
  FakeObserver.all = [];
  const sheet = document.head.appendChild(document.createElement('style'));
  sheet.textContent = `
    [data-motion="none"] { --motion-speed: 0; }
    [data-motion="reduced"] { --motion-movement: 0; }
  `;
  page = { heights: {}, list: LIST, hidden: false, sheet };
  vi.stubGlobal('ResizeObserver', FakeObserver);
  const proto = HTMLElement.prototype;
  vi.spyOn(proto, 'offsetTop', 'get').mockImplementation(offsetTop);
  vi.spyOn(proto, 'offsetLeft', 'get').mockImplementation(function (this: HTMLElement) {
    return this.tagName === 'UL' ? page.list.x : 0;
  });
  vi.spyOn(proto, 'offsetParent', 'get').mockImplementation(function (this: HTMLElement) {
    return isItem(this) ? this.parentElement : this === document.body ? null : document.body;
  });
  Object.assign(proto, {
    checkVisibility: () => !page.hidden,
    animate(this: Element, frames: FakeAnimation['frames'], options: KeyframeAnimationOptions) {
      const animation: FakeAnimation = {
        element: this,
        frames,
        options,
        currentTime: 0,
        playState: 'running',
        cancel() {
          this.currentTime = null;
          this.playState = 'idle';
        },
      };
      animations.push(animation);
      return animation;
    },
  });
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  Reflect.deleteProperty(HTMLElement.prototype, 'checkVisibility');
  Reflect.deleteProperty(HTMLElement.prototype, 'animate');
  page.sheet.remove();
  root.removeAttribute('data-motion');
  root.removeAttribute('style');
  document.body.replaceChildren();
});

@Component({
  imports: [Flip, FlipItem],
  template: `
    <ul t0Flip>
      @for (key of keys(); track key) {
        <li
          data-item
          [t0FlipItem]="key"
          [flipHeld]="byKeyboard() ? false : null"
          [attr.data-dragging]="dragged() === key ? '' : 'false'"
          [attr.data-settling]="settling() === key ? '' : null"
        >
          {{ key }}
        </li>
      }
    </ul>
    <span>{{ other() }}</span>
  `,
})
class List {
  readonly keys = signal(['a', 'b', 'c']);
  readonly dragged = signal<string | null>(null);
  readonly settling = signal<string | null>(null);
  readonly byKeyboard = signal(false);
  readonly other = signal(0);
}

async function render() {
  const fixture = TestBed.createComponent(List);
  document.body.append(fixture.nativeElement);
  await fixture.whenStable();
  const item = (key: string) => [...document.querySelectorAll('li')].find((li) => li.textContent!.trim() === key)!;
  return {
    fixture,
    list: fixture.componentInstance,
    item,
    /** The glides that started in `change`, as the place each starts at, from the place it goes to. */
    async after(change: () => void) {
      const count = animations.length;
      change();
      await fixture.whenStable();
      return Object.fromEntries(
        animations.slice(count).map(({ element, frames }) => [element.textContent!.trim(), frames.translate[0]]),
      );
    },
    resized: () => FakeObserver.all[0]!.callback(),
  };
}

const at = (y: number) => `0.00px ${y.toFixed(2)}px`;
const glideOf = (element: Element) => animations.filter((animation) => animation.element === element).at(-1)!;

describe('Flip', () => {
  it('does not move the first render', async () => {
    const { item } = await render();
    expect(animations).toEqual([]);
    expect(item('a').hasAttribute('data-starting-style')).toBe(false);
  });

  it('glides every item that a reorder moved, from its old place to the new one', async () => {
    const { list, after, item } = await render();
    expect(await after(() => list.keys.set(['c', 'a', 'b']))).toEqual({ a: at(-ROW), b: at(-ROW), c: at(2 * ROW) });
    const { frames, options } = glideOf(item('c'));
    expect(frames.translate.at(-1)).toBe(at(0));
    expect(options.id).toBe('t0-flip');
    expect(options.duration).toBeCloseTo((frames.translate.length - 1) * (1000 / 60), 6);
  });

  it('leaves the items alone that stay where they are', async () => {
    const { list, after } = await render();
    expect(await after(() => list.keys.set(['b', 'a', 'c']))).toEqual({ a: at(-ROW), b: at(ROW) });
    expect(await after(() => list.other.set(1))).toEqual({});
  });

  it('draws the spatial spring of the level', async () => {
    const { list, after, item, fixture } = await render();
    const host: HTMLElement = fixture.nativeElement;
    host.style.setProperty('--motion-speed', '2');
    host.style.setProperty('--motion-spring-spatial-response', '0.4');
    host.style.setProperty('--motion-spring-spatial-damping', '0.5');
    await after(() => list.keys.set(['b', 'a', 'c']));
    const spring = solveSpring(0.8, 0.5, -ROW, 0);
    const { translate } = glideOf(item('a')).frames;
    for (const frame of [1, 10, 30]) expect(translate[frame]).toBe(at(spring.position(frame * (1000 / 60))));
    // It swings past its place and back, and the last step is less than a pixel.
    const ys = translate.map((value) => parseFloat(value.split(' ')[1]!));
    expect(Math.max(...ys)).toBeGreaterThan(1);
    expect(Math.abs(ys.at(-2)!)).toBeLessThan(1);
  });

  it('goes on from where an interrupted item is, at the speed it has', async () => {
    const { list, after, item } = await render();
    await after(() => list.keys.set(['c', 'a', 'b']));
    const first = glideOf(item('c'));
    first.currentTime = 60;
    const spring = solveSpring(0.3, 0.85, 2 * ROW, 0);
    const moved = await after(() => list.keys.set(['a', 'b', 'c']));
    const from = spring.position(60) - 2 * ROW;
    expect(moved['c']).toBe(at(from));
    expect(first.playState).toBe('idle');
    const back = solveSpring(0.3, 0.85, from, spring.velocity(60));
    expect(glideOf(item('c')).frames.translate[3]).toBe(at(back.position(50)));
  });

  it('lets a glide run through a render that moves nothing', async () => {
    const { list, after, item } = await render();
    await after(() => list.keys.set(['b', 'a', 'c']));
    const running = glideOf(item('a'));
    running.currentTime = 50;
    expect(await after(() => list.other.set(1))).toEqual({});
    expect(running.playState).toBe('running');
  });

  it('starts a finished item from its place', async () => {
    const { list, after, item } = await render();
    await after(() => list.keys.set(['b', 'a', 'c']));
    Object.assign(glideOf(item('a')), { currentTime: 40, playState: 'finished' });
    expect((await after(() => list.keys.set(['a', 'b', 'c'])))['a']).toBe(at(ROW));
  });

  it('closes the gap of a removed item, and stops its glide', async () => {
    const { list, after, item } = await render();
    await after(() => list.keys.set(['b', 'a', 'c']));
    const gone = glideOf(item('b'));
    glideOf(item('a')).currentTime = 5000;
    expect(await after(() => list.keys.set(['a', 'c']))).toMatchObject({ c: at(ROW) });
    expect(gone.playState).toBe('idle');
  });

  it('glides the items under one that a render made taller', async () => {
    const { list, after } = await render();
    expect(
      await after(() => {
        page.heights['a'] = 100;
        list.other.set(1);
      }),
    ).toEqual({ b: at(-60), c: at(-60) });
  });

  it('takes the new places of a resize without a glide', async () => {
    const { list, after, resized, item } = await render();
    expect([...FakeObserver.all[0]!.targets]).toEqual([document.querySelector('ul'), item('a'), item('b'), item('c')]);
    page.heights['a'] = 100;
    resized();
    expect(await after(() => list.other.set(1))).toEqual({});
  });

  it('does not count a move of the list in the page', async () => {
    const { list, after } = await render();
    expect(
      await after(() => {
        page.list = { x: 0, y: 900 };
        list.other.set(1);
      }),
    ).toEqual({});
  });

  it('does not fly the items in when the list is shown again', async () => {
    const { list, after, resized } = await render();
    page.hidden = true;
    resized();
    expect(await after(() => list.keys.set(['c', 'b', 'a', 'd']))).toEqual({});
    page.hidden = false;
    expect(await after(() => list.other.set(1))).toEqual({});
    expect(document.querySelector('[data-starting-style]')).toBeNull();
  });

  it('gives an item that comes later its starting style', async () => {
    const { list, after, item } = await render();
    expect(await after(() => list.keys.set(['new', 'a', 'b', 'c']))).toEqual({ a: at(-ROW), b: at(-ROW), c: at(-ROW) });
    expect(item('new').hasAttribute('data-starting-style')).toBe(true);
    expect(item('a').hasAttribute('data-starting-style')).toBe(false);
    await vi.waitFor(() => expect(item('new').hasAttribute('data-starting-style')).toBe(false));
  });

  it('leaves the enter to t0Presence', async () => {
    @Component({
      imports: [Flip, FlipItem, Presence],
      template: `<ul t0Flip>@for (key of keys(); track key) { <li data-item t0Presence [presenceEnter]="false" [t0FlipItem]="key">{{ key }}</li> }</ul>`,
    })
    class Rows {
      readonly keys = signal(['a']);
    }
    const fixture = TestBed.createComponent(Rows);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    fixture.componentInstance.keys.set(['a', 'b']);
    await fixture.whenStable();
    expect(fixture.nativeElement.querySelectorAll('li')).toHaveLength(2);
    expect(document.querySelector('[data-starting-style]')).toBeNull();
  });

  it('follows a key to another element', async () => {
    @Component({
      imports: [Flip, FlipItem],
      template: `<ul t0Flip>@for (key of keys(); track $index) { <li data-item [t0FlipItem]="key">{{ key }}</li> }</ul>`,
    })
    class ByIndex {
      readonly keys = signal(['a', 'b']);
    }
    const fixture = TestBed.createComponent(ByIndex);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    const [first, second] = fixture.nativeElement.querySelectorAll('li');
    fixture.componentInstance.keys.set(['b', 'a']);
    await fixture.whenStable();
    expect(animations.map(({ element, frames }) => [element, frames.translate[0]])).toEqual([
      [first, at(ROW)],
      [second, at(-ROW)],
    ]);
  });

  it('gives an inner list its own items', async () => {
    @Component({
      imports: [Flip, FlipItem],
      template: `<div t0Flip><ul t0Flip [t0FlipItem]="'list'">@for (key of keys(); track key) { <li data-item [t0FlipItem]="key">{{ key }}</li> }</ul></div>`,
    })
    class Nested {
      readonly keys = signal(['a', 'b']);
    }
    const fixture = TestBed.createComponent(Nested);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    page.list = { x: 0, y: 0 };
    fixture.componentInstance.keys.set(['b', 'a']);
    await fixture.whenStable();
    expect(animations.map(({ element }) => element.tagName).sort()).toEqual(['LI', 'LI', 'UL']);
  });

  describe('with an item that something else moves', () => {
    const frame = () => new Promise((resolve) => requestAnimationFrame(resolve));
    const drag = (element: HTMLElement, y: number) => {
      vi.spyOn(window, 'getComputedStyle').mockImplementation(
        (el) => ({ getPropertyValue: (name: string) => (name === 'translate' && el === element ? `0px ${y}px` : '') }) as CSSStyleDeclaration,
      );
    };

    it('skips a dragged item, and glides the others around it', async () => {
      const { list, after } = await render();
      await after(() => list.dragged.set('a'));
      expect(await after(() => list.keys.set(['b', 'a', 'c']))).toEqual({ b: at(ROW) });
    });

    it('stops the glide of an item that is picked up', async () => {
      const { list, after, item } = await render();
      await after(() => list.keys.set(['b', 'a', 'c']));
      await after(() => list.dragged.set('a'));
      expect(glideOf(item('a')).playState).toBe('idle');
    });

    it.each(['data-dragging', 'data-settling'])('stops the glide as soon as %s is there, with no render', async (name) => {
      const { list, after, item } = await render();
      await after(() => list.keys.set(['b', 'a', 'c']));
      // `t0Drag` writes its attributes itself.
      item('a').setAttribute(name, '');
      await frame();
      expect(glideOf(item('a')).playState).toBe('idle');
      expect(glideOf(item('b')).playState).toBe('running');
    });

    it('lets a glide run that flipHeld says no pointer stops', async () => {
      const { list, after, item } = await render();
      list.byKeyboard.set(true);
      await after(() => list.keys.set(['b', 'a', 'c']));
      item('a').setAttribute('data-dragging', '');
      await frame();
      expect(glideOf(item('a')).playState).toBe('running');
    });

    it('looks at its items on each frame only while one of them glides', async () => {
      const { fixture, list, after, item } = await render();
      const frames = vi.spyOn(window, 'requestAnimationFrame');
      const asked = async () => {
        frames.mockClear();
        await new Promise((resolve) => setTimeout(resolve, 60));
        return frames.mock.calls.length;
      };
      expect(await asked()).toBe(0);
      await after(() => list.keys.set(['b', 'a', 'c']));
      expect(await asked()).toBeGreaterThan(1);
      for (const key of ['a', 'b']) glideOf(item(key)).playState = 'finished';
      await frame();
      expect(await asked()).toBe(0);
      await after(() => list.keys.set(['a', 'b', 'c']));
      fixture.destroy();
      expect(await asked()).toBe(0);
    });

    it('glides a dropped item from its last place under the pointer', async () => {
      const { list, after, item } = await render();
      await after(() => list.dragged.set('a'));
      await after(() => list.keys.set(['b', 'a', 'c']));
      drag(item('a'), 25);
      window.dispatchEvent(new Event('pointerup'));
      // The handlers of the drag clear its offset before the render.
      drag(item('a'), 0);
      window.dispatchEvent(new MouseEvent('pointermove', { buttons: 0 }));
      expect(await after(() => list.dragged.set(null))).toEqual({ a: at(25) });
    });

    it('stops the transition a class makes of the end of a drag', async () => {
      const { list, after, item } = await render();
      await after(() => list.dragged.set('a'));
      const move = { transitionProperty: 'translate', cancel: vi.fn() };
      const fade = { transitionProperty: 'opacity', cancel: vi.fn() };
      item('a').getAnimations = () => [move, fade] as unknown as Animation[];
      await after(() => list.dragged.set(null));
      expect(move.cancel).toHaveBeenCalledOnce();
      expect(fade.cancel).not.toHaveBeenCalled();
    });

    it('listens to the window only during a drag', async () => {
      const { list, after, item } = await render();
      const read = vi.spyOn(window, 'getComputedStyle');
      window.dispatchEvent(new Event('pointermove'));
      expect(read).not.toHaveBeenCalled();
      await after(() => list.dragged.set('a'));
      read.mockClear();
      window.dispatchEvent(new Event('pointermove'));
      expect(read).toHaveBeenCalledExactlyOnceWith(item('a'));
      await after(() => list.dragged.set(null));
      read.mockClear();
      window.dispatchEvent(new Event('pointermove'));
      expect(read).not.toHaveBeenCalled();
    });

    it('leaves an item that settles to its script, also at the end', async () => {
      const { list, after, item } = await render();
      await after(() => list.dragged.set('a'));
      drag(item('a'), 25);
      window.dispatchEvent(new Event('pointerup'));
      expect(
        await after(() => {
          list.dragged.set(null);
          list.settling.set('a');
        }),
      ).toEqual({});
      expect(await after(() => list.settling.set(null))).toEqual({});
    });

    it('glides a dragging item that flipHeld says no pointer moves', async () => {
      const { list, after } = await render();
      list.byKeyboard.set(true);
      await after(() => list.dragged.set('a'));
      expect(await after(() => list.keys.set(['b', 'a', 'c']))).toEqual({ a: at(-ROW), b: at(ROW) });
    });
  });

  it.each(['none', 'reduced'])('puts the items in place at once with data-motion="%s"', async (level) => {
    root.setAttribute('data-motion', level);
    const { list, after, item } = await render();
    expect(await after(() => list.keys.set(['c', 'a', 'b', 'd']))).toEqual({});
    // Under reduced motion the new item still fades.
    expect(item('d').hasAttribute('data-starting-style')).toBe(level === 'reduced');
  });

  it('works without requestAnimationFrame, ResizeObserver and Element.animate', async () => {
    vi.stubGlobal('requestAnimationFrame', undefined);
    vi.stubGlobal('ResizeObserver', undefined);
    Reflect.deleteProperty(HTMLElement.prototype, 'animate');
    const { list, after, item } = await render();
    expect(await after(() => list.keys.set(['new', 'c', 'a', 'b']))).toEqual({});
    expect(item('new').hasAttribute('data-starting-style')).toBe(false);
  });

  it('does nothing on the server', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    const { list, after, item } = await render();
    expect(await after(() => list.keys.set(['new', 'c', 'a', 'b']))).toEqual({});
    expect(item('new').getAttributeNames()).not.toContain('data-starting-style');
    expect(FakeObserver.all).toEqual([]);
  });

  it('stops watching when it goes away', async () => {
    const { fixture, list, after } = await render();
    await after(() => list.dragged.set('a'));
    fixture.destroy();
    expect(FakeObserver.all[0]!.connected).toBe(false);
    const read = vi.spyOn(window, 'getComputedStyle');
    window.dispatchEvent(new Event('pointermove'));
    expect(read).not.toHaveBeenCalled();
  });
});

describe('injectViewTransition', () => {
  @Component({ template: '<p>{{ text() }}</p>' })
  class Page {
    readonly text = signal('old');
    readonly run: ViewTransitionRunner = injectViewTransition();
  }

  let pseudo: { frames: Record<string, unknown[]>; options: KeyframeAnimationOptions }[];
  let log: string[];
  let stub: ReturnType<typeof vi.fn>;

  const drawn = () => document.querySelector('p')?.textContent ?? 'nothing';

  /** The browser takes the new picture as soon as the callback is done. */
  function stubTransitions(ready = () => Promise.resolve()) {
    stub = vi.fn((callback: () => Promise<void>) => {
      log.push(`old picture: ${drawn()}`);
      const done = Promise.resolve().then(callback);
      const finished = done.then(() => void log.push(`new picture: ${drawn()}`));
      return { ready: finished.then(ready), finished, updateCallbackDone: done.then(() => {}) };
    });
    Object.defineProperty(document, 'startViewTransition', { configurable: true, value: stub });
  }

  async function open() {
    const fixture = TestBed.createComponent(Page);
    TestBed.inject(ApplicationRef).attachView(fixture.componentRef.hostView);
    document.body.append(fixture.nativeElement);
    await fixture.whenStable();
    return fixture.componentInstance;
  }

  beforeEach(() => {
    log = [];
    pseudo = [];
    root.animate = ((frames: Record<string, unknown[]>, options: KeyframeAnimationOptions) => {
      pseudo.push({ frames, options });
      return { cancel: () => void log.push(`off ${options.pseudoElement}`) } as Animation;
    }) as unknown as typeof root.animate;
  });
  afterEach(() => {
    Reflect.deleteProperty(document, 'startViewTransition');
    Reflect.deleteProperty(root, 'animate');
  });

  it('renders the app after the update and before the new picture', async () => {
    stubTransitions();
    const page = await open();
    await page.run(async () => {
      await Promise.resolve();
      page.text.set('new');
      // Nothing has drawn the signal yet.
      log.push(`update: ${drawn()}`);
    });
    expect(log).toEqual(['old picture: old', 'update: old', 'new picture: new']);
    expect(pseudo).toEqual([]);
  });

  it('opens a circle from the middle of the element as it was before the update', async () => {
    stubTransitions();
    const page = await open();
    const origin = document.querySelector('p')!;
    origin.getBoundingClientRect = () => new DOMRect(100, 20, 40, 10);
    await page.run(() => origin.remove(), { origin });
    await vi.waitFor(() => expect(pseudo).toHaveLength(2));
    const [old, next] = pseudo;
    expect(old!.options.pseudoElement).toBe('::view-transition-old(root)');
    expect(old!.frames['opacity']).toEqual([1, 1]);
    expect(next!.options.pseudoElement).toBe('::view-transition-new(root)');
    expect(next!.options.duration).toBe(old!.options.duration);
    const circles = next!.frames['clipPath'] as string[];
    expect(circles[0]).toBe('circle(0.00px at 120px 25px)');
    const radius = Math.hypot(window.innerWidth - 120, window.innerHeight - 25);
    expect(circles.at(-1)).toBe(`circle(${radius.toFixed(2)}px at 120px 25px)`);
    // The morph role never passes its target.
    expect(Math.max(...circles.map((circle) => parseFloat(circle.slice(7))))).toBeLessThanOrEqual(radius + 0.01);
  });

  it('opens a circle from a point', async () => {
    stubTransitions();
    const page = await open();
    await page.run(() => {}, { origin: { x: 0, y: 8 } });
    await vi.waitFor(() => expect((pseudo[1]!.frames['clipPath'] as string[])[0]).toBe('circle(0.00px at 0px 8px)'));
  });

  // Chromium crashes the page when a script's animation is on a picture that the next transition throws away.
  it('takes the circle off the pictures before another transition starts', async () => {
    stubTransitions();
    const page = await open();
    await page.run(() => {}, { origin: { x: 0, y: 0 } });
    await vi.waitFor(() => expect(pseudo).toHaveLength(2));
    log = [];
    await page.run(() => page.text.set('new'));
    expect(log).toEqual(['off ::view-transition-old(root)', 'off ::view-transition-new(root)', 'old picture: old', 'new picture: new']);
  });

  it('is over as usual when the browser skips the transition', async () => {
    stubTransitions(() => Promise.reject(new Error('skipped')));
    const page = await open();
    await page.run(() => page.text.set('new'), { origin: { x: 0, y: 0 } });
    expect(log.at(-1)).toBe('new picture: new');
    await Promise.resolve();
    expect(pseudo).toEqual([]);
  });

  it('rejects with what the update throws', async () => {
    const page = await open();
    const fail = () => {
      throw new Error('no');
    };
    await expect(page.run(fail)).rejects.toThrow('no');
    stubTransitions();
    await expect(page.run(fail)).rejects.toThrow('no');
  });

  it('only runs the update in a browser without view transitions, and does so at once', async () => {
    const page = await open();
    const done = page.run(() => page.text.set('new'), { origin: { x: 0, y: 0 } });
    expect(page.text()).toBe('new');
    await done;
    expect(pseudo).toEqual([]);
  });

  it.each(['none', 'reduced'])('only runs the update with data-motion="%s"', async (level) => {
    stubTransitions();
    root.setAttribute('data-motion', level);
    const page = await open();
    await page.run(() => page.text.set('new'), { origin: { x: 0, y: 0 } });
    expect(page.text()).toBe('new');
    expect(stub).not.toHaveBeenCalled();
  });

  it('only runs the update on the server', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    stubTransitions();
    const page = await open();
    await page.run(() => page.text.set('new'));
    expect(page.text()).toBe('new');
    expect(stub).not.toHaveBeenCalled();
  });
});

import { Component, Directive, PLATFORM_ID, inject, provideZonelessChangeDetection, signal, viewChild, type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { createAgent } from '@ui-sdk/angular/agent';
import { checkPattern, checkServer } from '@ui-sdk/core/testing';

import {
  Drag,
  Hold,
  Scrub,
  drag,
  hold,
  provideDrag,
  scrub,
  type DragAxis,
  type DragBounds,
  type DragEnd,
  type DragPoint,
  type DragState,
  type ScrubValueChange,
} from './gesture';
import type { Spring, SpringRole } from './spring';

const agent = createAgent();
const root = document.documentElement;

// The timers, the frames and `performance.now` run on one clock that the test moves. jsdom has no
// layout, so `verification/motion` holds the checks that need real boxes and real pointers.
const FRAME = 16;
const wait = (ms: number) => vi.advanceTimersByTime(ms);
/** Runs what still waits first: ui-sdk asks for one frame at a time, and a frame that never came would hold up the next test. */
function realTime() {
  if (vi.isFakeTimers()) wait(1000);
  vi.useRealTimers();
}

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
});
afterEach(() => {
  // First the stubs, then the clock. A stub made on the fake clock puts the fake frames back.
  vi.unstubAllGlobals();
  realTime();
  vi.restoreAllMocks();
  root.removeAttribute('style');
  document.body.replaceChildren();
});

async function mount<T>(type: Type<T>, setup?: (component: T) => void, clock: 'fake' | 'real' = 'fake') {
  const fixture = TestBed.createComponent(type);
  setup?.(fixture.componentInstance);
  const host = document.body.appendChild(fixture.nativeElement as HTMLElement);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  if (clock === 'fake') vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout', 'requestAnimationFrame', 'cancelAnimationFrame', 'performance'] });
  return { fixture, component: fixture.componentInstance, get: (selector: string) => host.querySelector<HTMLElement>(selector)! };
}

function pointer(target: EventTarget, type: string, at: Partial<PointerEventInit> = {}) {
  const event = new PointerEvent(type, {
    bubbles: true,
    cancelable: true,
    composed: true,
    pointerId: 1,
    isPrimary: true,
    pointerType: 'mouse',
    button: type === 'pointermove' ? -1 : 0,
    buttons: type === 'pointerup' || type === 'pointercancel' ? 0 : 1,
    ...at,
  });
  Object.defineProperty(event, 'timeStamp', { value: performance.now() });
  target.dispatchEvent(event);
  return event;
}

function press(target: HTMLElement, key: string, more: KeyboardEventInit = {}, type = 'keydown') {
  target.focus();
  const event = new KeyboardEvent(type, { key, bubbles: true, cancelable: true, ...more });
  target.dispatchEvent(event);
  return event;
}

/** Presses at 0, 0 and moves to each place in turn, one frame apart. */
function pull(target: HTMLElement, ...places: readonly (number | readonly [number, number])[]) {
  pointer(target, 'pointerdown', { clientX: 0, clientY: 0 });
  for (const place of places) {
    const [clientX, clientY] = typeof place === 'number' ? [place, 0] : place;
    pointer(target, 'pointermove', { clientX, clientY });
    wait(FRAME);
  }
}
/** Lets go after a rest, so the release has no speed. */
function drop(target: HTMLElement) {
  wait(100);
  pointer(target, 'pointerup');
}

const place = (el: HTMLElement) => ['--motion-x', '--motion-y'].map((name) => el.style.getPropertyValue(name)).join(' ').trim();

@Component({
  imports: [Drag],
  template: `
    <div id="dialog" (keydown)="heard.push($event.key)">
      <div
        t0Drag
        aria-label="Photo"
        style="color: red"
        [axis]="axis()"
        [snapPoints]="snaps()"
        [bounds]="bounds()"
        [rubberBand]="band()"
        [spring]="spring()"
        [dragDisabled]="disabled()"
        (dragStart)="starts.push($event)"
        (dragMove)="moves.push($event)"
        (dragEnd)="ended($event)"
        (settle)="settles.push($event)"
      >
        <button (click)="clicks = clicks + 1">Open</button>
        <input aria-label="Title" />
        <img alt="" />
      </div>
    </div>
  `,
})
class Photo {
  readonly axis = signal<DragAxis>('x');
  readonly snaps = signal<readonly DragPoint[]>([]);
  readonly bounds = signal<DragBounds | 'parent' | null>(null);
  readonly band = signal(true);
  readonly spring = signal<SpringRole | Spring>('spatial');
  readonly disabled = signal(false);
  readonly drag = viewChild.required(Drag);
  readonly starts: DragState[] = [];
  readonly moves: DragState[] = [];
  readonly ends: DragEnd[] = [];
  readonly settles: DragPoint[] = [];
  readonly heard: string[] = [];
  clicks = 0;
  onEnd: (end: DragEnd) => void = () => {};
  ended(end: DragEnd) {
    this.ends.push(end);
    this.onEnd(end);
  }
}

describe('Drag with a pointer', () => {
  const photo = async (setup?: (photo: Photo) => void) => {
    const view = await mount(Photo, setup);
    return { ...view, el: view.get('[t0Drag]') };
  };

  it('has a name, a tab stop and the touch action of its axis, and keeps the style of its author', async () => {
    const { el, component, fixture } = await photo();
    expect(el).toHaveAttribute('role', 'group');
    expect(el).toHaveAttribute('tabindex', '0');
    expect(el.style.color).toBe('red');
    expect(el.style.touchAction).toBe('pan-y pinch-zoom');
    component.axis.set('y');
    fixture.detectChanges();
    expect(el.style.touchAction).toBe('pan-x pinch-zoom');
    component.axis.set('both');
    fixture.detectChanges();
    expect(el.style.touchAction).toBe('none');
  });

  it('takes the press after 4px, without a jump, and leaves a click below it', async () => {
    const { el, get, component } = await photo();
    const button = get('button');
    pull(button, 3);
    expect(el).not.toHaveAttribute('data-dragging');
    pointer(button, 'pointerup', { clientX: 3 });
    button.click();
    expect(component.clicks).toBe(1);
    expect(component.starts).toEqual([]);
    expect(component.ends).toEqual([]);

    pull(button, 5);
    expect(el).toHaveAttribute('data-dragging');
    expect(place(el)).toBe('1px');
    expect(component.starts).toEqual([{ x: 0, y: 0, velocity: { x: 0, y: 0 } }]);
    pointer(button, 'pointerup', { clientX: 5 });
    button.click();
    expect(component.clicks).toBe(1);
  });

  it('follows the pointer on its own axis and stays where it is let go', async () => {
    const { el, component } = await photo();
    pull(el, [10, 40], [54, 90]);
    expect(place(el)).toBe('50px');
    expect(component.moves.at(-1)).toMatchObject({ x: 50, y: 0 });
    expect(component.drag().state()).toMatchObject({ x: 50, y: 0, dragging: true });
    drop(el);
    expect(el).not.toHaveAttribute('data-dragging');
    expect(el).not.toHaveAttribute('data-settling');
    expect(component.ends).toEqual([
      { x: 50, y: 0, velocity: { x: 0, y: 0 }, canceled: false, projected: { x: 50, y: 0 }, target: { x: 50, y: 0 } },
    ]);
    expect(component.settles).toEqual([50]);

    // The next drag goes on from there.
    pull(el, 24);
    expect(place(el)).toBe('70px');
  });

  it('does not swing away and back when it is thrown with no snap point', async () => {
    const { el, component } = await photo();
    pull(el, 20, 40, 64);
    pointer(el, 'pointerup', { clientX: 64 });
    expect(component.ends[0]!.velocity.x).toBeGreaterThan(0.5);
    expect(component.ends[0]!.projected.x).toBeGreaterThan(100);
    expect(component.settles).toEqual([60]);
    wait(500);
    expect(place(el)).toBe('60px');
  });

  it('settles on the snap point its speed carries it to, on the spring', async () => {
    const { el, component } = await photo((photo) => photo.snaps.set([0, 300]));
    pull(el, 20, 40, 64);
    pointer(el, 'pointerup', { clientX: 64 });
    expect(component.ends[0]!.target).toEqual({ x: 300, y: 0 });
    expect(el).toHaveAttribute('data-settling');
    expect(el).not.toHaveAttribute('data-dragging');
    expect(component.settles).toEqual([]);
    wait(64);
    expect(parseFloat(place(el))).toBeGreaterThan(64);
    wait(600);
    expect(place(el)).toBe('300px');
    expect(el).not.toHaveAttribute('data-settling');
    expect(component.settles).toEqual([300]);

    // The same distance without speed goes back.
    component.drag().moveTo(0, { instant: true });
    pull(el, 20, 40, 64);
    drop(el);
    wait(600);
    expect(place(el)).toBe('0px');
    expect(component.settles).toEqual([300, 0, 0]);
  });

  it('is caught in flight where it is, and Escape sends it on', async () => {
    const { el, component } = await photo((photo) => photo.snaps.set([0, 300]));
    component.drag().moveTo(300);
    wait(80);
    const caught = parseFloat(place(el));
    expect(caught).toBeGreaterThan(20);
    expect(caught).toBeLessThan(280);
    pointer(el, 'pointerdown');
    pointer(el, 'pointermove', { clientX: 4 });
    expect(el).toHaveAttribute('data-dragging');
    expect(el).not.toHaveAttribute('data-settling');
    // The spring is stopped, so it stays there for as long as the pointer does.
    for (let frame = 0; frame < 5; frame++) {
      wait(FRAME);
      expect(parseFloat(place(el))).toBe(caught);
    }
    expect(component.settles).toEqual([]);

    press(el, 'Escape');
    expect(component.ends).toMatchObject([{ canceled: true, target: { x: 300, y: 0 } }]);
    expect(component.heard).toEqual([]);
    wait(600);
    expect(place(el)).toBe('300px');
    // The spring that was caught never reports, so there is one settle for the two moves.
    expect(component.settles).toEqual([300]);
  });

  it.each([
    ['Escape', (el: HTMLElement) => press(el, 'Escape')],
    ['a lost pointer', (el: HTMLElement) => pointer(el, 'pointercancel')],
  ])('goes back to its start after %s, without the speed of the drag', async (_, end) => {
    const { el, component } = await photo((photo) => photo.snaps.set([0, 100]));
    component.drag().moveTo(100, { instant: true });
    pull(el, -30, -64);
    expect(place(el)).toBe('40px');
    end(el);
    expect(component.ends).toMatchObject([{ canceled: true, velocity: { x: 0, y: 0 }, target: { x: 100, y: 0 } }]);
    wait(600);
    expect(place(el)).toBe('100px');
  });

  it('resists past its bounds, stops at them without the band, and comes back', async () => {
    const { el, component, fixture } = await photo((photo) => photo.bounds.set({ min: 0, max: 50 }));
    pull(el, 34, 94);
    const past = parseFloat(place(el));
    expect(past).toBeGreaterThan(50);
    expect(past).toBeLessThan(80);
    drop(el);
    wait(600);
    expect(place(el)).toBe('50px');

    component.band.set(false);
    fixture.detectChanges();
    pull(el, 34, 94);
    expect(place(el)).toBe('50px');
  });

  it('keeps inside its parent, and lets a larger element move to both edges of it', async () => {
    const sizes = (parent: number, el: number, left: number) => {
      vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockReturnValue(parent);
      vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(el);
      vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function (this: HTMLElement) {
        return this.matches('[t0Drag]') ? left : 0;
      });
    };
    const { component, el } = await photo((photo) => photo.bounds.set('parent'));
    sizes(300, 100, 20);
    const range = () =>
      [-9999, 9999].map((to) => {
        component.drag().moveTo(to, { instant: true });
        return place(el);
      });
    expect(range()).toEqual(['-20px', '180px']);
    sizes(300, 500, 0);
    expect(range()).toEqual(['-200px', '0px']);
  });

  it('returns on the axis that is past its bounds alone, and keeps the other one still', async () => {
    const { el } = await photo((photo) => {
      photo.axis.set('both');
      photo.bounds.set({ min: { x: 0, y: -40 }, max: { x: 50, y: 40 } });
    });
    pull(el, [30, 10], [60, 20], [94, 31]);
    pointer(el, 'pointerup', { clientX: 94, clientY: 31 });
    const places: string[][] = [];
    for (let frame = 0; frame < 40; frame++) {
      places.push(place(el).split(' '));
      wait(FRAME);
    }
    expect(parseFloat(places[0]![0]!)).toBeGreaterThan(50);
    expect(place(el)).toBe('50px 27px');
    expect([...new Set(places.map(([, y]) => y))]).toEqual(['27px']);
  });

  it('keeps the speed of an axis that is level with its snap point', async () => {
    const { el } = await photo((photo) => {
      photo.axis.set('both');
      photo.snaps.set([{ x: 0, y: 27 }, { x: 300, y: 27 }]);
    });
    pull(el, [30, 10], [60, 20], [94, 31]);
    pointer(el, 'pointerup', { clientX: 94, clientY: 31 });
    const ys: number[] = [];
    for (let frame = 0; frame < 60; frame++) {
      ys.push(parseFloat(place(el).split(' ')[1]!));
      wait(FRAME);
    }
    expect(ys[0]).toBe(27);
    expect(Math.max(...ys)).toBeGreaterThan(28);
    expect(place(el).split(' ')[1]).toBe('27px');
  });

  it('comes back into a parent that got smaller, and leaves the page the place it gave itself', async () => {
    const observers: { callback: () => void; targets: Set<Element> }[] = [];
    vi.stubGlobal(
      'ResizeObserver',
      class {
        readonly targets = new Set<Element>();
        constructor(readonly callback: () => void) {
          observers.push(this);
        }
        observe = (target: Element) => void this.targets.add(target);
        disconnect = () => this.targets.clear();
      },
    );
    const watching = () => observers.filter(({ targets }) => targets.size);
    const resize = () => watching().forEach(({ callback }) => callback());
    let room = 900;
    let left = 0;
    const visible = vi.fn(() => true);
    vi.spyOn(HTMLElement.prototype, 'clientWidth', 'get').mockImplementation(() => room);
    vi.spyOn(HTMLElement.prototype, 'offsetWidth', 'get').mockReturnValue(100);
    vi.spyOn(HTMLElement.prototype, 'offsetLeft', 'get').mockImplementation(function (this: HTMLElement) {
      return this.matches('[t0Drag]') ? left : 0;
    });
    const { el, component, fixture } = await photo();
    Object.assign(el, { checkVisibility: visible });
    // It watches only what it has to.
    expect(watching()).toEqual([]);
    component.bounds.set('parent');
    fixture.detectChanges();
    expect(watching().map(({ targets }) => [...targets])).toEqual([[el, el.parentElement]]);

    // The page itself laid it out past the edge, so it stays there until somebody moves it.
    left = -10;
    resize();
    expect([place(el), component.settles]).toEqual(['0px', []]);
    left = 0;

    component.drag().moveTo(800, { instant: true });
    resize();
    expect(component.settles).toEqual([800]);
    // A hidden parent has no size, and is no smaller for it.
    room = 0;
    visible.mockReturnValue(false);
    resize();
    expect(place(el)).toBe('800px');
    visible.mockReturnValue(true);
    room = 500;
    resize();
    expect(place(el)).toBe('400px');
    expect(el).not.toHaveAttribute('data-settling');
    expect(component.settles).toEqual([800, 400]);

    // On its way to a place that is now outside, it turns to the edge.
    component.drag().moveTo(0, { instant: true });
    component.drag().moveTo(400);
    wait(FRAME);
    room = 400;
    resize();
    expect(el).toHaveAttribute('data-settling');
    wait(700);
    expect(place(el)).toBe('300px');

    // Under the pointer it stays where the pointer has it, and the release brings it in.
    pull(el, -54);
    room = 300;
    resize();
    expect(place(el)).toBe('250px');
    expect(el).toHaveAttribute('data-dragging');
    drop(el);
    wait(700);
    expect(place(el)).toBe('200px');

    fixture.destroy();
    expect(watching()).toEqual([]);
  });

  it('lets a handler of dragEnd send it elsewhere, at the speed of the release', async () => {
    const run = async (onEnd: (photo: Photo) => void) => {
      const { el, component } = await photo((photo) => {
        photo.snaps.set([0]);
        photo.onEnd = () => onEnd(photo);
      });
      pull(el, 20, 40, 64);
      pointer(el, 'pointerup', { clientX: 64 });
      wait(FRAME);
      const first = parseFloat(place(el)) - 60;
      wait(900);
      realTime();
      return { first, end: place(el), settles: component.settles };
    };
    const thrown = await run((photo) => photo.drag().moveTo(500));
    expect(thrown).toMatchObject({ end: '500px', settles: [500] });
    const still = await run((photo) => setTimeout(() => photo.drag().moveTo(500, { instant: true })));
    expect(still.settles).toEqual([500]);
    // Over one frame the spring alone moves 440px by about 25.
    expect(thrown.first).toBeGreaterThan(30);
  });

  it('moves on both axes, with points', async () => {
    const { el, component } = await photo((photo) => {
      photo.axis.set('both');
      photo.snaps.set([{ x: 0, y: 0 }, { x: 100, y: 50 }]);
    });
    pull(el, [20, 20], [84, 54]);
    expect(place(el)).toBe('80px 50px');
    drop(el);
    wait(600);
    expect(place(el)).toBe('100px 50px');
    expect(component.settles).toEqual([{ x: 100, y: 50 }]);
  });

  it('starts no drag from a field, another button, a handled press or a second finger', async () => {
    const { el, get } = await photo();
    const tries: [HTMLElement, PointerEventInit][] = [
      [get('input'), {}],
      [el, { button: 2 }],
      [el, {}],
    ];
    const prevent = (event: Event) => event.preventDefault();
    for (const [index, [target, init]] of tries.entries()) {
      if (index === 2) el.firstElementChild!.addEventListener('pointerdown', prevent);
      const from = index === 2 ? (el.firstElementChild as HTMLElement) : target;
      pointer(from, 'pointerdown', init);
      pointer(from, 'pointermove', { clientX: 40 });
      wait(FRAME);
      expect(el).not.toHaveAttribute('data-dragging');
    }
    pull(el, 40);
    pointer(el, 'pointerdown', { pointerId: 2, clientX: 900 });
    pointer(el, 'pointermove', { pointerId: 2, clientX: 990 });
    wait(FRAME);
    expect(place(el)).toBe('36px');
  });

  it('leaves a finger that moves across its axis to scroll the page', async () => {
    const { el, component, fixture } = await photo();
    const swipe = (clientX: number, clientY: number, pointerType: string) => {
      pointer(el, 'pointerdown', { pointerType });
      pointer(el, 'pointermove', { clientX, clientY, pointerType });
      const started = el.hasAttribute('data-dragging');
      pointer(el, 'pointercancel', { pointerType });
      return started;
    };
    expect(swipe(3, 9, 'touch')).toBe(false);
    expect(component.ends).toEqual([]);
    expect(swipe(9, 3, 'touch')).toBe(true);
    // A mouse scrolls nothing as it moves.
    expect(swipe(3, 9, 'mouse')).toBe(true);
    component.axis.set('y');
    fixture.detectChanges();
    expect(swipe(9, 3, 'touch')).toBe(false);
    component.axis.set('both');
    fixture.detectChanges();
    expect(swipe(9, 3, 'touch')).toBe(true);
  });

  // jsdom has no pointer capture. The button answers as an element does that the browser gave a finger to.
  it('gives the pointer of a finger on a child back, and leaves the press to a child that takes it', async () => {
    const { el, get } = await photo();
    const button = get('button');
    let holder: HTMLElement | null = null;
    Object.assign(button, {
      hasPointerCapture: () => holder === button,
      setPointerCapture: () => (holder = button),
      releasePointerCapture: () => (holder = null),
    });
    const swipe = (pointerType: string) => {
      holder = button;
      pointer(button, 'pointerdown', { pointerType });
      const held = holder === button;
      pointer(button, 'pointermove', { clientX: 9, clientY: 3, pointerType });
      const started = el.hasAttribute('data-dragging');
      pointer(button, 'pointercancel', { pointerType });
      return [held, started];
    };
    expect(swipe('touch')).toEqual([false, true]);
    expect(swipe('pen')).toEqual([false, true]);
    // A mouse belongs to an element only when that element took it.
    expect(swipe('mouse')).toEqual([true, false]);
    button.addEventListener('pointerdown', (event) => button.setPointerCapture(event.pointerId));
    expect(swipe('touch')).toEqual([true, false]);
  });

  it('leaves a finger that moves along its axis to a scroller inside it', async () => {
    const { el, get } = await photo();
    const button = get('button');
    const swipe = (clientX: number, clientY: number, pointerType: string) => {
      pointer(button, 'pointerdown', { pointerType });
      pointer(button, 'pointermove', { clientX, clientY, pointerType });
      const started = el.hasAttribute('data-dragging');
      pointer(button, 'pointercancel', { pointerType });
      return started;
    };
    const sheet = document.head.appendChild(document.createElement('style'));
    try {
      sheet.textContent = 'button { overflow-x: hidden }';
      expect(swipe(9, 3, 'touch')).toBe(true);
      sheet.textContent = 'button { overflow-x: auto }';
      expect([swipe(9, 3, 'touch'), swipe(9, 3, 'pen'), swipe(9, 3, 'mouse')]).toEqual([false, false, true]);
    } finally {
      sheet.remove();
    }
  });

  it("stops the browser's own drag of an image only while it is pressed", async () => {
    const { el, get } = await photo();
    const dragstart = () => !get('img').dispatchEvent(new Event('dragstart', { bubbles: true, cancelable: true }));
    expect(dragstart()).toBe(false);
    pointer(get('img'), 'pointerdown');
    expect(dragstart()).toBe(true);
    pointer(el, 'pointerup');
    expect(dragstart()).toBe(false);
  });

  it('does nothing while disabled, and lets go when it is disabled', async () => {
    const { el, component, fixture } = await photo();
    pull(el, 44);
    component.disabled.set(true);
    fixture.detectChanges();
    expect(component.ends).toMatchObject([{ canceled: true }]);
    wait(600);
    expect(place(el)).toBe('0px');
    expect(el).toHaveAttribute('aria-disabled', 'true');
    expect(el).not.toHaveAttribute('tabindex');
    expect(el.style.touchAction).toBe('');
    pull(el, 44);
    expect(press(el, 'ArrowRight').defaultPrevented).toBe(false);
    expect(place(el)).toBe('0px');
    // It is a rule for people: the page may still move it.
    component.drag().moveTo(30, { instant: true });
    expect(place(el)).toBe('30px');
  });

  it('cleans up when it is destroyed in a drag and in flight', async () => {
    for (const start of [(el: HTMLElement) => pull(el, 44), (_: HTMLElement, photo: Photo) => photo.drag().moveTo(400)]) {
      const { el, component, fixture } = await photo();
      start(el, component);
      fixture.destroy();
      const before = place(el);
      pointer(el, 'pointermove', { clientX: 90 });
      wait(2 * FRAME);
      // Nothing asks for another frame.
      expect(vi.getTimerCount()).toBe(0);
      expect(place(el)).toBe(before);
      expect(component.settles).toEqual([]);
      realTime();
    }
  });
});

describe('Drag without a pointer', () => {
  const photo = async (setup?: (photo: Photo) => void) => {
    const view = await mount(Photo, setup);
    const el = view.get('[t0Drag]');
    const key = (name: string, more?: KeyboardEventInit) => {
      const event = press(el, name, more);
      wait(700);
      return { at: place(el), taken: event.defaultPrevented };
    };
    return { ...view, el, key };
  };

  it('moves by a step, by ten with Shift, and back to its start with Escape', async () => {
    const { key, component } = await photo();
    expect(key('ArrowRight')).toEqual({ at: '16px', taken: true });
    expect(key('ArrowRight', { shiftKey: true }).at).toBe('176px');
    expect(key('ArrowLeft').at).toBe('160px');
    expect(component.settles).toEqual([16, 176, 160]);
    expect(component.heard).toEqual([]);
    expect(key('Escape')).toEqual({ at: '0px', taken: true });
    // With nothing to take back, Escape is for the dialog around it.
    expect(key('Escape').taken).toBe(false);
    expect(component.heard).toEqual(['Escape']);
  });

  it('glides there on the spring, and a second key goes on from the place it was going to', async () => {
    const { el } = await photo();
    press(el, 'ArrowRight');
    expect(el).toHaveAttribute('data-settling');
    expect(place(el)).toBe('0px');
    wait(48);
    press(el, 'ArrowRight');
    expect(parseFloat(place(el))).toBeGreaterThan(0);
    wait(700);
    expect(place(el)).toBe('32px');
  });

  it('leaves the keys it has no use for', async () => {
    const { key, get } = await photo();
    for (const name of ['ArrowUp', 'ArrowDown', 'Home', 'End', 'Enter', 'a']) expect(key(name).taken).toBe(false);
    expect(key('ArrowRight', { ctrlKey: true }).taken).toBe(false);
    expect(press(get('input'), 'ArrowRight').defaultPrevented).toBe(false);
  });

  it('goes from snap point to snap point, and to the ends', async () => {
    const { key } = await photo((photo) => photo.snaps.set([100, -100, 0]));
    expect(key('ArrowRight').at).toBe('100px');
    expect(key('ArrowRight')).toEqual({ at: '100px', taken: true });
    expect(key('Home').at).toBe('-100px');
    expect(key('ArrowRight').at).toBe('0px');
    expect(key('End').at).toBe('100px');
  });

  it('stays in its bounds, and goes to them with Home and End', async () => {
    const { key } = await photo((photo) => photo.bounds.set({ min: -10, max: 20 }));
    expect(key('ArrowRight').at).toBe('16px');
    expect(key('ArrowRight').at).toBe('20px');
    expect(key('Home').at).toBe('-10px');
    expect(key('End').at).toBe('20px');
  });

  it('takes the four arrows on both axes, to the snap point that lies best in that direction', async () => {
    const { key } = await photo((photo) => {
      photo.axis.set('both');
      photo.snaps.set([{ x: 0, y: 0 }, { x: 100, y: 0 }, { x: 60, y: 90 }, { x: 0, y: 100 }]);
    });
    expect(key('ArrowRight').at).toBe('100px 0px');
    expect(key('Home').at).toBe('0px 0px');
    expect(key('ArrowDown').at).toBe('0px 100px');
    expect(key('ArrowUp').at).toBe('0px 0px');
  });

  it('is moved by the page, within its bounds, and refuses what is not a place', async () => {
    const { component, el } = await photo((photo) => photo.bounds.set({ min: 0, max: 80 }));
    const { moveTo } = { moveTo: (point: DragPoint, options?: { instant?: boolean }) => component.drag().moveTo(point, options) };
    moveTo(500, { instant: true });
    expect(place(el)).toBe('80px');
    expect(el).not.toHaveAttribute('data-settling');
    expect(component.settles).toEqual([80]);
    moveTo({ x: 40, y: 900 });
    wait(700);
    expect(place(el)).toBe('40px');
    expect(() => moveTo(Number.NaN)).toThrow('A drag moves to a number of pixels');
    expect(() => moveTo({ x: 4 } as never)).toThrow('A drag moves to a number of pixels');
  });

  it('ends a drag under way when the page moves it', async () => {
    const { component, el } = await photo();
    pull(el, 44);
    component.drag().moveTo(-20);
    expect(component.ends).toMatchObject([{ canceled: true, x: 40 }]);
    pointer(el, 'pointermove', { clientX: 200 });
    wait(700);
    expect(place(el)).toBe('-20px');
    expect(component.settles).toEqual([-20]);
  });

  it.each([
    ['reduced motion', '--motion-movement'],
    ['speed 0', '--motion-speed'],
  ])('jumps under %s, and has no band', async (_, name) => {
    root.style.setProperty(name, '0');
    const { component, el, fixture } = await photo((photo) => photo.bounds.set({ min: 0, max: 40 }));
    press(el, 'ArrowRight');
    expect(place(el)).toBe('16px');
    expect(component.settles).toEqual([16]);
    component.spring.set({ response: 0.4, damping: 1 });
    fixture.detectChanges();
    pull(el, 34, 94);
    expect(place(el)).toBe('40px');
    drop(el);
    expect(component.settles).toEqual([16, 40]);
    press(el, 'Home');
    expect(place(el)).toBe('0px');
  });

  it('takes a spring of your own, at the speed of the page', async () => {
    const halfway = async (speed: string) => {
      root.style.setProperty('--motion-speed', speed);
      const { component, el } = await photo((photo) => photo.spring.set({ response: 0.4, damping: 1 }));
      component.drag().moveTo(100);
      wait(96);
      const at = parseFloat(place(el));
      realTime();
      return at;
    };
    const [full, slow] = [await halfway('1'), await halfway('2')];
    expect(full).toBeGreaterThan(30);
    expect(slow).toBeLessThan(full / 1.5);
    expect(slow).toBeGreaterThan(0);
  });

  it('takes its settings from the directive that hosts it', async () => {
    @Directive({ selector: '[t0Card]', hostDirectives: [Drag], providers: [provideDrag({ axis: 'y', snapPoints: [0, 60] })] })
    class Card {
      readonly settles: DragPoint[] = [];
      constructor() {
        inject(Drag).settle.subscribe((point) => this.settles.push(point));
      }
    }
    @Component({ imports: [Card], template: `<div t0Card aria-label="Card"></div>` })
    class Stack {
      readonly card = viewChild.required(Card);
    }
    const { get, component } = await mount(Stack);
    const el = get('[t0Card]');
    press(el, 'ArrowDown');
    wait(700);
    expect(place(el)).toBe('60px');
    expect(component.card().settles).toEqual([60]);
  });
});

@Component({
  imports: [Hold],
  template: `
    <button
      t0Hold
      [duration]="duration()"
      [holdDisabled]="disabled()"
      [haptics]="haptics()"
      (holdProgress)="progress.push($event)"
      (holdComplete)="log.push('complete')"
      (holdCancel)="log.push('cancel')"
      (click)="log.push('click')"
    >
      Hold to delete
    </button>
  `,
})
class Remove {
  readonly duration = signal<number | null>(null);
  readonly disabled = signal(false);
  readonly haptics = signal(false);
  readonly progress: number[] = [];
  readonly log: string[] = [];
}

describe('Hold', () => {
  const remove = async (setup?: (remove: Remove) => void) => {
    const view = await mount(Remove, setup);
    const el = view.get('button');
    return { ...view, el, filled: () => Number(el.style.getPropertyValue('--motion-progress')) };
  };
  /** How long a press takes to complete, to the nearest 10ms. */
  const timeToHold = ({ el, component }: { el: HTMLElement; component: Remove }) => {
    pointer(el, 'pointerdown');
    let ms = 0;
    while (!component.log.includes('complete') && ms < 5000) {
      wait(10);
      ms += 10;
    }
    pointer(el, 'pointerup');
    return ms;
  };

  it('fills while it is held, and completes once', async () => {
    const { el, filled, component } = await remove();
    expect(el).toHaveAttribute('type', 'button');
    expect(filled()).toBe(0);
    pointer(el, 'pointerdown');
    expect(el).toHaveAttribute('data-holding');
    wait(400);
    expect(filled()).toBeCloseTo(0.5, 1);
    expect(component.log).toEqual([]);
    wait(400);
    expect(filled()).toBe(1);
    expect(el).toHaveAttribute('data-held');
    expect(component.log).toEqual(['complete']);
    wait(2000);
    expect(filled()).toBe(1);
    pointer(el, 'pointerup');
    el.click();
    wait(1000);
    expect(filled()).toBe(0);
    expect(component.log).toEqual(['complete']);
    expect(component.progress.at(0)).toBeGreaterThan(0);
    expect(component.progress.at(-1)).toBe(0);
    expect(Math.max(...component.progress)).toBe(1);
  });

  it('cancels an early release, clicks, and springs back', async () => {
    const { el, filled, component } = await remove();
    pointer(el, 'pointerdown');
    wait(600);
    const before = filled();
    pointer(el, 'pointerup');
    el.click();
    expect(component.log).toEqual(['cancel', 'click']);
    expect(filled()).toBe(before);
    const way = Array.from({ length: 10 }, () => (wait(20), filled()));
    // It starts at no speed, gets faster, and slows down.
    expect(way[0]).toBeGreaterThan(0.95 * before);
    expect(way).toEqual([...way].sort((a, b) => b - a));
    expect(way.at(-1)).toBeGreaterThan(0);
    wait(2000);
    expect(filled()).toBe(0);
    expect(component.log).toEqual(['cancel', 'click']);
  });

  it('goes on from the fill that is left, and takes the rest of the time', async () => {
    const { el, filled, component } = await remove((remove) => remove.duration.set(2000));
    pointer(el, 'pointerdown');
    wait(1200);
    pointer(el, 'pointerup');
    wait(60);
    const left = filled();
    expect(left).toBeGreaterThan(0.3);
    expect(left).toBeLessThan(0.6);
    component.log.length = 0;
    pointer(el, 'pointerdown');
    wait(20);
    expect(filled()).toBeGreaterThanOrEqual(left);
    const rest = 2000 * (1 - left) - 20;
    wait(rest - 40);
    expect(component.log).toEqual([]);
    wait(60);
    expect(component.log).toEqual(['complete']);
    pointer(el, 'pointerup');
  });

  it('takes 400ms at least, however much is left', async () => {
    const { el, filled, component } = await remove();
    pointer(el, 'pointerdown');
    wait(760);
    pointer(el, 'pointerup');
    expect(filled()).toBeGreaterThan(0.9);
    component.log.length = 0;
    pointer(el, 'pointerdown');
    wait(380);
    expect(component.log).toEqual([]);
    wait(40);
    expect(component.log).toEqual(['complete']);
    pointer(el, 'pointerup');
  });

  it('is canceled by a pointer that slides well off it, which clicks nothing', async () => {
    const { el, component } = await remove();
    vi.spyOn(el, 'getBoundingClientRect').mockReturnValue(new DOMRect(0, 0, 200, 40));
    pointer(el, 'pointerdown', { clientX: 190, clientY: 20 });
    // A long way inside the button, and a little outside of it.
    pointer(el, 'pointermove', { clientX: 5, clientY: 20 });
    pointer(el, 'pointermove', { clientX: 222, clientY: 20 });
    wait(100);
    expect(component.log).toEqual([]);
    expect(el).toHaveAttribute('data-holding');
    pointer(el, 'pointermove', { clientX: 226, clientY: 20 });
    expect(component.log).toEqual(['cancel']);
    expect(el).not.toHaveAttribute('data-holding');
    pointer(el, 'pointerup', { clientX: 190, clientY: 20 });
    el.click();
    wait(1000);
    expect(component.log).toEqual(['cancel']);
    expect(timeToHold({ el, component })).toBe(800);
  });

  it.each([
    ['touch', true, [[12]]],
    ['touch', false, []],
    ['mouse', true, []],
  ] as const)('shakes a phone once when it is complete, if asked: %s, %s', async (pointerType, haptics, calls) => {
    const vibrate = vi.fn();
    Object.defineProperty(navigator, 'vibrate', { value: vibrate, configurable: true });
    const { el } = await remove((remove) => remove.haptics.set(haptics));
    pointer(el, 'pointerdown', { pointerType });
    wait(1000);
    pointer(el, 'pointerup', { pointerType });
    expect(vibrate.mock.calls).toEqual(calls);
    Reflect.deleteProperty(navigator, 'vibrate');
  });

  it.each([' ', 'Enter'])('is held with the key %j, and a short press only clicks', async (key) => {
    const { el, component, filled } = await remove();
    press(el, key);
    wait(300);
    press(el, key, { repeat: true });
    wait(300);
    expect(filled()).toBeGreaterThan(0.5);
    wait(300);
    expect(component.log).toEqual(['complete']);
    press(el, key, {}, 'keyup');
    wait(400);

    press(el, key);
    wait(100);
    press(el, key, {}, 'keyup');
    wait(1000);
    expect(component.log).toEqual(['complete', 'cancel', 'click']);
  });

  it.each([
    ['Escape', (el: HTMLElement) => press(el, 'Escape')],
    ['a lost focus', (el: HTMLElement) => el.blur()],
  ])('is canceled by %s', async (_, end) => {
    const { el, component } = await remove();
    press(el, ' ');
    wait(400);
    end(el);
    wait(1000);
    expect(component.log).toEqual(['cancel']);
  });

  it.each([
    ['the token', null, '', 800],
    ['a token of its own', null, '--motion-hold-duration: 1.2s', 1200],
    ['its input', 1000, '', 1000],
    ['the speed', 1000, '--motion-speed: 1.5', 1500],
    ['400ms at the least', 100, '', 400],
    ['400ms at speed 0', null, '--motion-speed: 0', 400],
    ['400ms at speed 0 with its input', 1000, '--motion-speed: 0', 400],
  ])('takes %s', async (_, duration, style, expected) => {
    root.setAttribute('style', style);
    expect(timeToHold(await remove((remove) => remove.duration.set(duration)))).toBe(expected);
  });

  it('takes the speed of the moment it is pressed', async () => {
    const view = await remove();
    expect(timeToHold(view)).toBe(800);
    wait(1000);
    view.component.log.length = 0;
    root.style.setProperty('--motion-speed', '2');
    expect(timeToHold(view)).toBe(1600);
  });

  it('still fills under reduced motion, and empties at once', async () => {
    root.style.setProperty('--motion-movement', '0');
    const { el, filled } = await remove();
    pointer(el, 'pointerdown');
    wait(400);
    expect(filled()).toBeCloseTo(0.5, 1);
    pointer(el, 'pointerup');
    expect(filled()).toBe(0);
  });

  it('cannot be held while it is disabled, by its input or by the attribute', async () => {
    const { el, component, fixture } = await remove((remove) => remove.disabled.set(true));
    expect(el).toHaveAttribute('aria-disabled', 'true');
    const tryIt = () => {
      pointer(el, 'pointerdown');
      wait(1000);
      pointer(el, 'pointerup');
      press(el, ' ');
      wait(1000);
      press(el, ' ', {}, 'keyup');
    };
    tryIt();
    component.disabled.set(false);
    fixture.detectChanges();
    el.setAttribute('disabled', '');
    tryIt();
    expect(component.log).not.toContain('complete');
    expect(component.progress).toEqual([]);
  });

  it('stops when it is destroyed', async () => {
    const { el, component, fixture } = await remove();
    pointer(el, 'pointerdown');
    wait(100);
    const count = component.progress.length;
    fixture.destroy();
    wait(1000);
    expect(component.log).toEqual([]);
    expect(component.progress).toHaveLength(count);
  });
});

@Component({
  imports: [Scrub],
  template: `
    <div [dir]="dir()">
      <span
        t0Scrub
        [(value)]="value"
        [min]="min"
        [max]="max"
        [step]="step"
        [scrubDisabled]="disabled()"
        (beforeValueChange)="before($event)"
        (valueCommit)="commits.push($event)"
        aria-label="Opacity"
        >Opacity</span
      >
    </div>
    <span id="free" t0Scrub [defaultValue]="5" pixelsPerStep="1" aria-label="Size">Size</span>
  `,
})
class Field {
  readonly value = signal(50);
  readonly dir = signal<'ltr' | 'rtl'>('ltr');
  readonly disabled = signal(false);
  readonly commits: number[] = [];
  readonly reasons: string[] = [];
  min = 0;
  max = 100;
  step = 1;
  refuse = false;
  before(change: ScrubValueChange) {
    this.reasons.push(`${change.reason} ${change.value}`);
    if (this.refuse) change.cancel();
  }
}

describe('Scrub', () => {
  const field = async (setup?: (field: Field) => void) => {
    const view = await mount(Field, setup);
    const el = view.get('[t0Scrub]');
    /** Presses, and moves by each distance, with a render after each, as a page has. */
    const scrubBy = (target: HTMLElement, distances: readonly number[], more: PointerEventInit = {}) => {
      let clientX = 0;
      pointer(target, 'pointerdown', { clientX });
      for (const movementX of distances) {
        clientX += movementX;
        pointer(target, 'pointermove', { clientX, movementX, ...more });
        wait(FRAME);
        view.fixture.detectChanges();
      }
    };
    return { ...view, el, scrubBy };
  };

  it('follows the pattern of a slider', async () => {
    const { get } = await mount(Field, undefined, 'real');
    await checkPattern(get('[t0Scrub]').parentElement!, 'slider');
  });

  it('changes by a step for each 2px, and commits on the release', async () => {
    const { el, component, scrubBy } = await field();
    scrubBy(el, [10, 10]);
    expect(el).toHaveAttribute('data-scrubbing');
    expect(component.value()).toBe(60);
    expect(el).toHaveAttribute('aria-valuenow', '60');
    expect(component.commits).toEqual([]);
    // The browser draws nothing between the last move and the release.
    pointer(el, 'pointermove', { clientX: 26, movementX: 6 });
    pointer(el, 'pointerup', { clientX: 26 });
    expect(component.commits).toEqual([63]);
    expect(el).not.toHaveAttribute('data-scrubbing');
    expect(component.reasons.at(-1)).toBe('scrub 63');
  });

  it('adds up slow moves, stops at the ends, and turns around there at once', async () => {
    const { el, component, scrubBy } = await field();
    scrubBy(el, [3, 1, 1, 1]);
    expect(component.value()).toBe(53);
    pointer(el, 'pointerup');
    scrubBy(el, [400, -10]);
    expect(component.value()).toBe(95);
  });

  it('takes ten steps with Shift, and a step of its own', async () => {
    const { el, component, scrubBy } = await field((field) => (field.step = 0.5));
    scrubBy(el, [4], { shiftKey: true });
    expect(component.value()).toBe(60);
    scrubBy(el, []);
    pointer(el, 'pointerup');
    scrubBy(el, [3]);
    expect(component.value()).toBe(61);
  });

  it('leaves a click alone', async () => {
    const { el, component, scrubBy } = await field();
    scrubBy(el, [2]);
    pointer(el, 'pointerup');
    expect(component.value()).toBe(50);
    expect(component.commits).toEqual([]);
  });

  it('leaves a finger that moves down to scroll the page', async () => {
    const { el } = await field();
    pointer(el, 'pointerdown', { pointerType: 'touch' });
    pointer(el, 'pointermove', { pointerType: 'touch', clientX: 2, clientY: 9, movementX: 2 });
    expect(el).not.toHaveAttribute('data-scrubbing');
  });

  it('puts the value back on Escape', async () => {
    const { el, component, scrubBy, fixture } = await field();
    scrubBy(el, [10, 10]);
    press(el, 'Escape');
    fixture.detectChanges();
    expect(component.value()).toBe(50);
    expect(component.commits).toEqual([]);
    expect(el).not.toHaveAttribute('data-scrubbing');
  });

  it('turns around in right to left, with the pointer and the keys', async () => {
    const { el, component, scrubBy, fixture } = await field((field) => field.dir.set('rtl'));
    scrubBy(el, [10]);
    pointer(el, 'pointerup');
    expect(component.value()).toBe(45);
    press(el, 'ArrowLeft');
    fixture.detectChanges();
    expect(component.value()).toBe(46);
  });

  it('takes the keys of a slider, and commits each', async () => {
    const { el, component, fixture } = await field();
    const key = (name: string, more?: KeyboardEventInit) => {
      press(el, name, more);
      fixture.detectChanges();
      return component.value();
    };
    expect(key('ArrowRight')).toBe(51);
    expect(key('ArrowLeft', { shiftKey: true })).toBe(41);
    expect(key('PageUp')).toBe(51);
    expect(key('End')).toBe(100);
    expect(key('Home')).toBe(0);
    expect(component.commits).toEqual([51, 41, 51, 100, 0]);
    expect(press(el, 'ArrowRight', { metaKey: true }).defaultPrevented).toBe(false);
  });

  it('lets a parent refuse a change', async () => {
    const { el, component, fixture } = await field((field) => (field.refuse = true));
    press(el, 'ArrowRight');
    fixture.detectChanges();
    expect(component.value()).toBe(50);
    expect(component.commits).toEqual([]);
    expect(component.reasons).toEqual(['step-key 51']);
  });

  it('keeps its own value without a binding', async () => {
    const { get, scrubBy } = await field();
    const free = get('#free');
    expect(free).toHaveAttribute('aria-valuenow', '5');
    scrubBy(free, [10]);
    pointer(free, 'pointerup');
    expect(free).toHaveAttribute('aria-valuenow', '15');
  });

  it('lets go when it is disabled during a scrub, and puts the value back', async () => {
    const { el, component, scrubBy, fixture, get } = await field();
    scrubBy(el, [20, 20]);
    expect(component.value()).toBe(70);
    component.disabled.set(true);
    fixture.detectChanges();
    await Promise.resolve();
    fixture.detectChanges();
    expect(el).not.toHaveAttribute('data-scrubbing');
    expect(component.value()).toBe(50);
    expect(el).toHaveAttribute('aria-valuenow', '50');
    pointer(el, 'pointermove', { clientX: 80, movementX: 40 });
    wait(FRAME);
    pointer(el, 'pointerup', { clientX: 80 });
    expect(component.value()).toBe(50);
    expect(component.commits).toEqual([]);
    // Another scrub is not cut off by it.
    scrubBy(get('#free'), [10]);
    expect(get('#free')).toHaveAttribute('data-scrubbing');
  });

  it('does nothing while disabled', async () => {
    const { el, component, scrubBy } = await field((field) => field.disabled.set(true));
    scrubBy(el, [20]);
    press(el, 'ArrowRight');
    expect(component.value()).toBe(50);
    expect(el).toHaveAttribute('aria-disabled', 'true');
    expect(el).not.toHaveAttribute('tabindex');
  });
});

describe('a gesture inside another one', () => {
  @Component({
    imports: [Drag, Scrub],
    template: `
      <div id="panel" t0Drag aria-label="Panel">
        <div id="card" t0Drag aria-label="Card" [dragDisabled]="disabled()"></div>
        <span t0Scrub [(value)]="value" aria-label="Opacity">Opacity</span>
      </div>
    `,
  })
  class Inspector {
    readonly disabled = signal(false);
    readonly value = signal(10);
  }

  it('takes the press alone: a scrub in a drag', async () => {
    const { component, get } = await mount(Inspector);
    pull(get('[t0Scrub]'), 40);
    expect(component.value()).toBe(30);
    expect(get('#panel')).not.toHaveAttribute('data-dragging');
    expect(place(get('#panel'))).toBe('0px');
  });

  it('takes the press alone: a drag in a drag, and leaves it to the outer one while it is disabled', async () => {
    const { component, get, fixture } = await mount(Inspector);
    pull(get('#card'), 40);
    expect([place(get('#card')), place(get('#panel'))]).toEqual(['36px', '0px']);
    drop(get('#card'));
    component.disabled.set(true);
    fixture.detectChanges();
    pull(get('#card'), 40);
    expect([place(get('#card')), place(get('#panel'))]).toEqual(['36px', '36px']);
  });
});

describe('for an agent', () => {
  @Component({
    imports: [Drag, Hold, Scrub],
    template: `
      <div t0Drag [bounds]="{ min: 0, max: 100 }" [dragDisabled]="disabled()" aria-label="Photo" (settle)="log.push('settle ' + $event)"></div>
      <button t0Hold [holdDisabled]="disabled()" (holdComplete)="log.push('delete')">Hold to delete</button>
      <button t0Hold data-agent-confirm="Empties the trash" (holdComplete)="log.push('empty')">Hold to empty</button>
      <span t0Scrub [(value)]="value" [scrubDisabled]="disabled()" aria-label="Opacity">Opacity</span>
    `,
  })
  class Page {
    readonly disabled = signal(false);
    readonly value = signal(50);
    readonly log: string[] = [];
  }
  const entries = () => agent.snapshot().filter((entry) => !entry.offPage);

  it('lists each one with a name and its action, and does what a person can', async () => {
    root.style.setProperty('--motion-speed', '0');
    const { component, get } = await mount(Page, undefined, 'real');
    expect(entries().map(({ label, actions }) => [label, actions])).toEqual([
      ['Photo', ['moveTo']],
      ['Hold to delete', ['confirm']],
      ['Hold to empty', ['confirm']],
      ['Opacity', ['setValue']],
    ]);

    const result = await agent.act({
      steps: [
        { ref: 'Photo', action: 'moveTo', args: [400] },
        { ref: 'Hold to delete', action: 'confirm', args: [] },
        { ref: 'Opacity', action: 'setValue', args: [7] },
      ],
    });
    expect(result.ok, result.error?.message).toBe(true);
    expect(place(get('[t0Drag]'))).toBe('100px');
    expect(component.value()).toBe(7);
    expect(component.log).toEqual(['settle 100', 'delete']);

    const refused = await agent.act({ steps: [{ ref: 'Hold to empty', action: 'confirm', args: [] }] });
    expect(refused.ok).toBe(false);
    expect(component.log).not.toContain('empty');
  });

  it('leaves out what is disabled', async () => {
    await mount(Page, (page) => page.disabled.set(true), 'real');
    expect(entries().map(({ label }) => label)).toEqual(['Hold to empty']);
  });
});

describe('on the server', () => {
  it.each([
    ['drag', () => checkServer(drag, {}, '<root aria-label="Photo">Photo</root>')],
    ['hold', () => checkServer(hold, {}, '<root as="button">Hold to delete</root>')],
    ['scrub', () => checkServer(scrub, { defaultValue: 5 }, '<root aria-label="Opacity">Opacity</root>')],
  ])('renders %s with no place and no progress', (_, render) => {
    const html = render();
    expect(html).toContain('role=');
    expect(html).not.toContain('--motion');
  });

  it('builds the three directives with the server platform', () => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    const types: Type<unknown>[] = [Photo, Remove, Field];
    for (const type of types) expect(() => TestBed.createComponent(type).detectChanges()).not.toThrow();
  });
});

// Last in the file: a frame that ui-sdk asks for here never comes, and it waits for that one from then on.
describe('in a page with no requestAnimationFrame', () => {
  it('moves the element at once', async () => {
    const { component, get } = await mount(Photo, (photo) => photo.snaps.set([0, 100]));
    const el = get('[t0Drag]');
    vi.stubGlobal('requestAnimationFrame', undefined);
    press(el, 'ArrowRight');
    expect(place(el)).toBe('100px');
    component.drag().moveTo(0);
    expect(place(el)).toBe('0px');
    expect(component.settles).toEqual([100, 0]);
  });

  it('completes a hold', async () => {
    const { component, get } = await mount(Remove);
    const el = get('button');
    const filled = () => Number(el.style.getPropertyValue('--motion-progress'));
    vi.stubGlobal('requestAnimationFrame', undefined);
    pointer(el, 'pointerdown');
    wait(790);
    expect(component.log).toEqual([]);
    wait(10);
    expect(component.log).toEqual(['complete']);
    expect(filled()).toBe(1);
    pointer(el, 'pointerup');
    expect(filled()).toBe(0);
  });
});

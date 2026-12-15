import { Component, PLATFORM_ID, provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { AutoSize } from './auto-size';

// jsdom has no layout, no ResizeObserver and no Element.animate. `Page` stands in for the three: it
// gives the wrapper its size through a stylesheet, and an animation that runs wins over the content.

@Component({
  imports: [AutoSize],
  template: `
    <div t0AutoSize [axis]="axis()">
      @if (swapped()) {
        <section></section>
      } @else {
        <p></p>
      }
    </div>
  `,
})
class Host {
  readonly axis = signal<'block' | 'inline' | 'both'>('block');
  readonly swapped = signal(false);
}

class FakeObserver {
  static all: FakeObserver[] = [];
  readonly targets = new Set<Element>();
  constructor(readonly callback: ResizeObserverCallback) {
    FakeObserver.all.push(this);
  }
  observe(target: Element) {
    this.targets.add(target);
  }
  unobserve(target: Element) {
    this.targets.delete(target);
  }
  disconnect() {
    this.targets.clear();
  }
  report(...targets: Element[]) {
    const entries = targets.filter((target) => this.targets.has(target)).map((target) => ({ target }) as ResizeObserverEntry);
    if (entries.length) this.callback(entries, this as unknown as ResizeObserver);
  }
}

interface FakeAnimation {
  frames: Keyframe[];
  options: KeyframeAnimationOptions;
  startTime: number | null;
  onfinish: (() => void) | null;
  oncancel: (() => void) | null;
  cancel(): void;
}

const TRANSITION = `
  transition-property: opacity, width, height;
  transition-duration: 0.1s, 0.3s, 0.3s;
  transition-timing-function: ease, linear(0, 0.5 20%, 1), linear(0, 0.5 20%, 1);
`;

let page: {
  content: { height: number; width: number };
  animated: string;
  transition: string;
  hidden: boolean;
  sheet: HTMLStyleElement;
  animations: FakeAnimation[];
};

const draw = () => {
  const { content, animated, transition, hidden, sheet } = page;
  sheet.textContent = `
    [data-motion="none"] { --motion-speed: 0; }
    [data-motion="reduced"] { --motion-movement: 0; }
    [t0AutoSize] { ${hidden ? '' : `block-size: ${content.height}px; inline-size: ${content.width}px;`} ${transition} ${animated} }
  `;
};

function stubAnimate(host: HTMLElement) {
  host.animate = ((frames: Keyframe[], options: KeyframeAnimationOptions) => {
    const animation: FakeAnimation = {
      frames,
      options,
      startTime: null,
      onfinish: null,
      oncancel: null,
      cancel() {
        this.startTime = null;
        page.animated = '';
        draw();
      },
    };
    page.animations.push(animation);
    return animation as unknown as Animation;
  }) as typeof host.animate;
}

async function render({ level }: { level?: string } = {}) {
  const fixture = TestBed.createComponent(Host);
  const host: HTMLElement = fixture.nativeElement.querySelector('[t0AutoSize]');
  if (level) fixture.nativeElement.setAttribute('data-motion', level);
  document.body.append(fixture.nativeElement);
  stubAnimate(host);
  await fixture.whenStable();
  const observer = FakeObserver.all[0];
  // Observing an element reports it once.
  observer?.report(host, host.firstElementChild!);
  return {
    fixture,
    host,
    observer: observer!,
    /** Lays the new content out and reports what changed, the wrapper first. */
    grow(height: number, width = page.content.width) {
      page.content = { height, width };
      draw();
      observer!.report(host, host.firstElementChild!);
    },
    /** Puts the wrapper at a size between the two of the animation that runs. */
    advance(css: string) {
      page.animated = css;
      draw();
    },
    finish() {
      page.animated = '';
      draw();
      page.animations.at(-1)!.onfinish!();
      observer!.report(host);
    },
  };
}

const px = (from: number, to: number) => [{ blockSize: `${from}px` }, { blockSize: `${to}px` }];

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  FakeObserver.all = [];
  vi.stubGlobal('ResizeObserver', FakeObserver);
  Object.defineProperty(document, 'timeline', { configurable: true, value: { currentTime: 500 } });
  const sheet = document.head.appendChild(document.createElement('style'));
  page = { content: { height: 100, width: 80 }, animated: '', transition: TRANSITION, hidden: false, sheet, animations: [] };
  draw();
});
afterEach(() => {
  vi.unstubAllGlobals();
  Reflect.deleteProperty(document, 'timeline');
  page.sheet.remove();
  document.body.replaceChildren();
});

describe('AutoSize', () => {
  describe.each([true, false])('with interpolate-size supported: %s', (supported) => {
    beforeEach(() => vi.stubGlobal('CSS', { supports: () => supported }));

    it('switches interpolate-size on only where the browser has it', async () => {
      const { host } = await render();
      expect(host.style.getPropertyValue('interpolate-size')).toBe(supported ? 'allow-keywords' : '');
    });

    it('does not animate the first size, and animates from the last to the next', async () => {
      const { grow } = await render();
      expect(page.animations).toEqual([]);
      grow(240);
      expect(page.animations).toHaveLength(1);
      expect(page.animations[0]!.frames).toEqual(px(100, 240));
    });

    it('starts an interrupted change from the size the wrapper has', async () => {
      const { grow, advance, finish } = await render();
      grow(300);
      advance('block-size: 180px;');
      grow(50);
      expect(page.animations.map(({ frames }) => frames)).toEqual([px(100, 300), px(180, 50)]);
      finish();
      grow(60);
      expect(page.animations.at(-1)!.frames).toEqual(px(50, 60));
    });

    it.each(['none', 'reduced'])('changes at once at data-motion="%s"', async (level) => {
      const { host, grow } = await render({ level });
      grow(240);
      expect(page.animations).toEqual([]);
      expect(host.style.blockSize + host.style.height).toBe('');
    });
  });

  it('takes the duration and the easing that the class gives the size', async () => {
    const { grow } = await render();
    grow(240);
    expect(page.animations[0]!.options).toMatchObject({ duration: 300, easing: 'linear(0, 0.5 20%, 1)' });
  });

  // The rows of a list inside start to glide with the next frame. A wrapper that is ahead cuts them off.
  it('leaves its start to the frame that shows it, and goes on at once when it takes over', async () => {
    const { grow, advance } = await render();
    grow(240);
    expect(page.animations[0]!.startTime).toBe(null);
    advance('block-size: 150px;');
    grow(300);
    expect(page.animations[1]!.startTime).toBe(500);
  });

  it.each([
    ['no transition', ''],
    ['a transition of other properties', 'transition: opacity 0.3s ease;'],
    ['a transition of 0s, as with data-instant', 'transition: height 0s ease;'],
  ])('changes at once with %s', async (_, transition) => {
    page.transition = transition;
    draw();
    const { grow } = await render();
    grow(240);
    expect(page.animations).toEqual([]);
  });

  it('leaves no inline size on the wrapper, while it animates and after', async () => {
    const { host, grow, finish } = await render();
    grow(240);
    expect(host.getAttribute('style') ?? '').not.toMatch(/block-size|height|width/);
    finish();
    expect(host.getAttribute('style') ?? '').not.toMatch(/block-size|height|width/);
  });

  it('animates the sides of its axis', async () => {
    const { fixture, grow, finish } = await render();
    fixture.componentInstance.axis.set('inline');
    await fixture.whenStable();
    grow(240);
    expect(page.animations).toEqual([]);
    grow(240, 200);
    expect(page.animations[0]!.frames).toEqual([{ inlineSize: '80px' }, { inlineSize: '200px' }]);
    finish();
    fixture.componentInstance.axis.set('both');
    await fixture.whenStable();
    grow(50, 90);
    expect(page.animations[1]!.frames).toEqual([
      { blockSize: '240px', inlineSize: '200px' },
      { blockSize: '50px', inlineSize: '90px' },
    ]);
  });

  it('goes on with its animation when the end stays the same', async () => {
    const { grow, advance } = await render();
    grow(240);
    // As the browser writes it with the first frame.
    page.animations[0]!.startTime = 500;
    advance('block-size: 150px;');
    grow(240, 90);
    expect(page.animations).toHaveLength(1);
    expect(page.animations[0]!.startTime).toBe(500);
  });

  it('animates to the size of a child that replaces the first', async () => {
    const { fixture, host, observer } = await render();
    const first = host.firstElementChild!;
    fixture.componentInstance.swapped.set(true);
    await fixture.whenStable();
    expect(observer.targets.has(first)).toBe(false);
    page.content.height = 40;
    draw();
    observer.report(host, host.firstElementChild!);
    expect(host.firstElementChild!.localName).toBe('section');
    expect(page.animations[0]!.frames).toEqual(px(100, 40));
  });

  it('starts from the size a class gave the wrapper since the content last changed', async () => {
    const { host, observer, grow } = await render();
    page.content.height = 160;
    draw();
    observer.report(host);
    expect(page.animations).toEqual([]);
    grow(240);
    expect(page.animations[0]!.frames).toEqual(px(160, 240));
  });

  it('does not watch the wrapper while it animates, which would be a ResizeObserver loop', async () => {
    const { host, observer, grow, finish } = await render();
    grow(240);
    expect(observer.targets.has(host)).toBe(false);
    page.animations[0]!.oncancel!();
    expect(observer.targets.has(host)).toBe(false);
    finish();
    expect(observer.targets.has(host)).toBe(true);
  });

  it('does not watch the content between a motion it gives up and the next frame, which would be a ResizeObserver loop', async () => {
    const { fixture, host, observer, grow, advance } = await render();
    const content = host.firstElementChild!;
    grow(240);
    // Less than half a pixel from where it started, and the content is as it was again.
    advance('block-size: 100.25px;');
    grow(100);
    expect(page.animations).toHaveLength(1);
    expect(observer.targets.has(content)).toBe(false);
    page.animations[0]!.oncancel!();
    expect([host, content].map((target) => observer.targets.has(target))).toEqual([true, true]);
    grow(240);
    expect(page.animations[1]!.frames).toEqual(px(100, 240));

    // Content that took its place before the next frame is watched, and the old one is not watched again.
    advance('block-size: 239.75px;');
    fixture.nativeElement.setAttribute('data-motion', 'none');
    grow(300);
    fixture.componentInstance.swapped.set(true);
    await fixture.whenStable();
    page.animations[1]!.oncancel!();
    expect(observer.targets.has(content)).toBe(false);
    expect(observer.targets.has(host.firstElementChild!)).toBe(true);
  });

  it('follows a part inside that animates its own size, and lets a wrapper in CSS run', async () => {
    const { host, grow, advance, observer } = await render();
    grow(150);
    advance('block-size: 120px;');
    host.getAnimations = () => [{ id: '', transitionProperty: 'grid-template-rows' } as unknown as Animation];
    grow(170);
    expect(page.animations).toHaveLength(1);
    page.animations[0]!.oncancel!();
    expect(observer.targets.has(host)).toBe(true);
    // A bar that changes its width says nothing about the height.
    host.getAnimations = () => [{ id: '', transitionProperty: 'width' } as unknown as Animation];
    grow(240);
    expect(page.animations[1]!.frames).toEqual(px(170, 240));
  });

  it('does not animate into or out of display: none', async () => {
    const { grow } = await render();
    page.hidden = true;
    grow(0);
    page.hidden = false;
    grow(240);
    expect(page.animations).toEqual([]);
    grow(300);
    expect(page.animations[0]!.frames).toEqual(px(240, 300));
  });

  it('stops watching once it is destroyed', async () => {
    const { fixture, observer, grow } = await render();
    grow(240);
    fixture.destroy();
    expect(observer.targets.size).toBe(0);
    expect(page.animations[0]!.onfinish).toBeNull();
  });

  it('works without requestAnimationFrame, and does nothing without ResizeObserver or animate', async () => {
    vi.stubGlobal('requestAnimationFrame', undefined);
    const { host, grow, finish } = await render();
    grow(240);
    expect(page.animations).toHaveLength(1);
    finish();
    Reflect.deleteProperty(host, 'animate');
    expect(() => grow(300)).not.toThrow();

    vi.stubGlobal('ResizeObserver', undefined);
    await TestBed.createComponent(Host).whenStable();
    expect(FakeObserver.all).toHaveLength(1);
  });

  it('writes nothing and watches nothing on the server', async () => {
    vi.stubGlobal('CSS', { supports: () => true });
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    const fixture = TestBed.createComponent(Host);
    await fixture.whenStable();
    expect(FakeObserver.all).toEqual([]);
    expect(fixture.nativeElement.querySelector('[t0AutoSize]').getAttribute('style')).toBeNull();
  });
});

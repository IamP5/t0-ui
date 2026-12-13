import {
  Component,
  Directive,
  PLATFORM_ID,
  effect,
  inject,
  input,
  provideZonelessChangeDetection,
  signal,
  viewChild,
  type Type,
} from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { Toggle as TogglePrimitive, ToggleGroup as ToggleGroupPrimitive } from '@ui-sdk/angular/toggle';

import { Highlight, HighlightIndicator, HighlightItem, provideHighlight, type HighlightMode } from './highlight';

// jsdom has no layout, so an element says its box in `data-box`: left, top, width and height, as
// `offsetLeft` and the others count them. verification/motion holds the checks that need a browser.
const EDGES = ['left', 'top', 'width', 'height'] as const;
const OFFSETS = ['offsetLeft', 'offsetTop', 'offsetWidth', 'offsetHeight'] as const;

class Resizes {
  static all: Resizes[] = [];
  readonly observed = new Set<Element>();
  disconnected = false;
  constructor(readonly callback: () => void) {
    Resizes.all.push(this);
  }
  observe(element: Element) {
    this.observed.add(element);
  }
  unobserve(element: Element) {
    this.observed.delete(element);
  }
  disconnect() {
    this.disconnected = true;
  }
  static fire() {
    for (const one of Resizes.all) if (!one.disconnected) one.callback();
  }
}

let frames: (() => void)[];
const nextFrame = () => frames.splice(0).forEach((run) => run());
/** The state attributes the indicator had each time the code made the browser apply its styles. */
let settled: string[];

beforeEach(() => {
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
  Resizes.all = [];
  frames = [];
  settled = [];
  vi.stubGlobal('ResizeObserver', Resizes);
  vi.stubGlobal('requestAnimationFrame', (run: () => void) => frames.push(run));
  vi.stubGlobal('cancelAnimationFrame', (id: number) => void (frames[id - 1] = () => {}));
  OFFSETS.forEach((name, index) =>
    vi.spyOn(HTMLElement.prototype, name, 'get').mockImplementation(function (this: HTMLElement) {
      if (name === 'offsetWidth' && this.matches('[aria-hidden]')) {
        settled.push(['data-instant', 'data-hidden'].filter((state) => this.hasAttribute(state)).join(' '));
      }
      return Number(this.dataset['box']?.split(' ')[index] ?? 0);
    }),
  );
});
afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

async function mount<T>(type: Type<T>, setup?: (component: T) => void) {
  const fixture = TestBed.createComponent(type);
  setup?.(fixture.componentInstance);
  const root = document.body.appendChild(fixture.nativeElement as HTMLElement);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  const get = (id: string) => root.querySelector<HTMLElement>(`#${id}`)!;
  const indicator = () => root.querySelector<HTMLElement>('[aria-hidden]')!;
  return {
    component: fixture.componentInstance,
    fixture,
    get,
    indicator,
    render: async (change: (component: T) => void) => {
      change(fixture.componentInstance);
      await fixture.whenStable();
    },
    /** The box the indicator is drawn at, or why it is not drawn. */
    at: () => {
      const element = indicator();
      if (!element.hasAttribute('data-visible')) return 'nowhere';
      if (element.hasAttribute('data-hidden')) return 'hidden';
      return EDGES.map((edge) => element.style.getPropertyValue(`--motion-indicator-${edge}`)).join(' ');
    },
    instant: () => indicator().hasAttribute('data-instant'),
    targets: () => [...root.querySelectorAll('[data-highlight-target]')].map((element) => element.id).join(' '),
  };
}

const over = (element: HTMLElement, pointerType = 'mouse') =>
  element.dispatchEvent(new PointerEvent('pointerover', { bubbles: true, pointerType }));
const leave = (element: HTMLElement) => element.dispatchEvent(new PointerEvent('pointerleave'));

interface Option {
  readonly id: string;
  readonly box: string;
  readonly variant?: string;
  readonly disabled?: boolean;
}
const OPTIONS: readonly Option[] = [
  { id: 'a', box: '0 0 40 20' },
  { id: 'b', box: '40 0 60 20', variant: 'destructive' },
  { id: 'c', box: '100 0 30 20' },
];
const A = '0px 0px 40px 20px';
const B = '40px 0px 60px 20px';
const C = '100px 0px 30px 20px';

@Component({
  imports: [Highlight, HighlightItem, HighlightIndicator],
  template: `
    <div id="list" t0Highlight [mode]="mode()" [stateSelector]="stateSelector()">
      @if (indicator()) {
        <span t0HighlightIndicator class="bg-accent"></span>
      }
      @for (option of options(); track option.id) {
        <button
          t0HighlightItem
          [id]="option.id"
          [attr.data-box]="option.box"
          [attr.data-variant]="option.variant"
          [disabled]="!!option.disabled"
          [attr.data-pressed]="pressed() === option.id ? '' : null"
        >
          <i [id]="option.id + '-icon'"></i>
        </button>
      }
      <input id="other" />
    </div>
    <button id="outside"></button>
  `,
})
class List {
  readonly mode = signal<HighlightMode>('state');
  readonly stateSelector = signal<string | null>(null);
  readonly indicator = signal(true);
  readonly pressed = signal<string | null>('a');
  readonly options = signal(OPTIONS);
  readonly highlight = viewChild.required(Highlight);
}

describe('mode state', () => {
  it('stands on the chosen item from the first render, with no fade and no glide', async () => {
    const { at, instant, indicator, targets, get } = await mount(List);
    expect(at()).toBe(A);
    expect(instant()).toBe(true);
    expect(targets()).toBe('a');
    expect(get('list')).toHaveAttribute('data-highlight', '');
    nextFrame();
    expect(instant()).toBe(false);
    expect(settled).toEqual(['data-instant']);
    expect(indicator()).toHaveAttribute('aria-hidden', 'true');
    expect(indicator()).toHaveClass('motion-indicator', 'bg-accent');
  });

  it('glides to the next chosen item', async () => {
    const { at, instant, render, targets } = await mount(List);
    nextFrame();
    await render((list) => list.pressed.set('c'));
    expect(at()).toBe(C);
    expect(instant()).toBe(false);
    expect(targets()).toBe('c');
  });

  it('fades out where it stands when no item is chosen, and fades in at the next one', async () => {
    const { at, indicator, instant, render, targets } = await mount(List);
    nextFrame();
    await render((list) => list.pressed.set(null));
    expect(at()).toBe('hidden');
    expect(indicator().style.getPropertyValue('--motion-indicator-width')).toBe('40px');
    expect(targets()).toBe('');

    settled = [];
    await render((list) => list.pressed.set('b'));
    expect(settled).toEqual(['data-instant data-hidden']);
    expect(at()).toBe(B);
    expect(instant()).toBe(false);
  });

  it.each([
    ['data-highlighted', ''],
    ['aria-checked', 'true'],
    ['aria-selected', 'true'],
    ['aria-current', 'page'],
    ['data-active', ''],
  ])('finds an item with %s="%s"', async (name, value) => {
    const { at, get, render } = await mount(List, (list) => list.pressed.set(null));
    get('b').setAttribute(name, value);
    await render((list) => list.options.set([...OPTIONS]));
    expect(at()).toBe(B);
  });

  it.each(['aria-checked', 'aria-selected', 'aria-current', 'data-active'])('passes over %s="false"', async (name) => {
    const { at, get, render } = await mount(List, (list) => list.pressed.set(null));
    get('b').setAttribute(name, 'false');
    await render((list) => list.options.set([...OPTIONS]));
    expect(at()).toBe('nowhere');
  });

  it('prefers the highlighted item of a list to the selected one, and a stateSelector to both', async () => {
    const { at, get, render } = await mount(List, (list) => list.pressed.set(null));
    get('a').setAttribute('aria-selected', 'true');
    get('c').setAttribute('data-highlighted', '');
    await render((list) => list.options.set([...OPTIONS]));
    expect(at()).toBe(C);
    await render((list) => list.stateSelector.set('[aria-selected="true"]'));
    expect(at()).toBe(A);
  });

  it('reads an attribute that changed without a render after refresh()', async () => {
    const { at, component, fixture, get } = await mount(List);
    get('a').removeAttribute('data-pressed');
    const refreshed = component.highlight();
    refreshed.refresh();
    // The list calls refresh() in its output, which can come before the attribute.
    get('b').setAttribute('data-pressed', '');
    expect(at()).toBe(A);
    await fixture.whenStable();
    expect(at()).toBe(B);
  });

  it('ignores the mouse and the focus', async () => {
    const { at, get } = await mount(List);
    over(get('b'));
    get('c').focus();
    expect(at()).toBe(A);
  });

  it('repeats the variant of the item, also one that changes in place', async () => {
    const { indicator, render } = await mount(List);
    expect(indicator()).not.toHaveAttribute('data-variant');
    await render((list) => list.pressed.set('b'));
    expect(indicator()).toHaveAttribute('data-variant', 'destructive');
    await render((list) => list.options.set(OPTIONS.map((option) => ({ ...option, variant: 'outline' }))));
    expect(indicator()).toHaveAttribute('data-variant', 'outline');
    await render((list) => list.options.set(OPTIONS.map((option) => ({ ...option, variant: undefined }))));
    expect(indicator()).not.toHaveAttribute('data-variant');
  });

  it('takes the corners of the item, also where the place stays', async () => {
    const { get, indicator, render } = await mount(List);
    const radius = () => indicator().style.getPropertyValue('--motion-indicator-radius');
    get('a').style.borderRadius = '7px';
    get('b').style.borderRadius = '9px';
    await render((list) => list.options.set([...OPTIONS]));
    expect(radius()).toBe('7px');
    await render((list) => list.pressed.set('b'));
    expect(radius()).toBe('9px');
    await render((list) => list.pressed.set(null));
    expect(radius()).toBe('9px');
  });

  it('moves on when the chosen item is removed', async () => {
    const { at, render, targets } = await mount(List);
    await render((list) => list.options.set(OPTIONS.slice(1)));
    expect(at()).toBe('hidden');
    expect(targets()).toBe('');
  });
});

describe('mode hover', () => {
  const hover = () => mount(List, (list) => list.mode.set('hover'));

  it('follows the mouse at once, from an element inside an item too, and hides when it leaves', async () => {
    const { at, get, targets } = await hover();
    expect(at()).toBe('nowhere');
    over(get('a'));
    expect(at()).toBe(A);
    over(get('b-icon'));
    expect(at()).toBe(B);
    expect(targets()).toBe('b');
    // A gap between two items.
    over(get('list'));
    expect(at()).toBe(B);
    leave(get('list'));
    expect(at()).toBe('hidden');
  });

  it('follows the focus, and hides when it leaves the container', async () => {
    const { at, get } = await hover();
    get('a').focus();
    expect(at()).toBe(A);
    get('b').focus();
    expect(at()).toBe(B);
    get('outside').focus();
    expect(at()).toBe('hidden');
  });

  it('passes over touch and a disabled item', async () => {
    const { at, get, render } = await hover();
    over(get('a'), 'touch');
    expect(at()).toBe('nowhere');
    over(get('a'));
    await render((list) => list.options.set(OPTIONS.map((option) => ({ ...option, disabled: option.id === 'b' }))));
    over(get('b'));
    expect(at()).toBe(A);
  });
});

describe('mode focus', () => {
  it('follows the focus only, and hides when it goes to something that is no item', async () => {
    const { at, get } = await mount(List, (list) => list.mode.set('focus'));
    over(get('a'));
    expect(at()).toBe('nowhere');
    get('b').focus();
    expect(at()).toBe(B);
    get('other').focus();
    expect(at()).toBe('hidden');
    get('c').focus();
    expect(at()).toBe(C);
    get('outside').focus();
    expect(at()).toBe('hidden');
  });

  it('starts on the item that has focus before the indicator is here', async () => {
    const { at, get, render } = await mount(List, (list) => {
      list.mode.set('focus');
      list.indicator.set(false);
    });
    get('b').focus();
    await render((list) => list.indicator.set(true));
    expect(at()).toBe(B);
  });
});

describe('without an indicator, and turned off', () => {
  it('does nothing until an indicator is here, and again once it is gone', async () => {
    const listen = vi.spyOn(HTMLElement.prototype, 'addEventListener');
    const matches = vi.spyOn(HTMLElement.prototype, 'getBoundingClientRect');
    const { at, get, render, targets } = await mount(List, (list) => {
      list.mode.set('hover');
      list.indicator.set(false);
    });
    over(get('a'));
    expect(get('list')).not.toHaveAttribute('data-highlight');
    expect(targets()).toBe('');
    expect(Resizes.all).toEqual([]);
    expect(matches).not.toHaveBeenCalled();
    expect(listen.mock.calls.filter(([type]) => /^(pointer|focus)/.test(type))).toEqual([]);

    await render((list) => list.indicator.set(true));
    over(get('a'));
    expect(at()).toBe(A);
    await render((list) => list.indicator.set(false));
    expect(get('list')).not.toHaveAttribute('data-highlight');
    expect(targets()).toBe('');
    expect(Resizes.all.map((one) => one.disconnected)).toEqual([true]);
    over(get('b'));
    expect(targets()).toBe('');
  });

  it('is off after setDisabled(true), and on again after setDisabled(false)', async () => {
    const { at, get, indicator, render, targets } = await mount(List);
    await render((list) => list.highlight().setDisabled(true));
    expect(at()).toBe('nowhere');
    expect(targets()).toBe('');
    expect(get('list')).not.toHaveAttribute('data-highlight');
    nextFrame();
    expect(indicator()).not.toHaveAttribute('data-instant');

    await render((list) => list.pressed.set('b'));
    expect(at()).toBe('nowhere');
    await render((list) => list.highlight().setDisabled(false));
    expect(at()).toBe(B);
    expect(indicator()).toHaveAttribute('data-instant');
  });

  it('refresh() asks for no render while it is off', async () => {
    const { component, fixture } = await mount(List, (list) => list.indicator.set(false));
    component.highlight().refresh();
    expect(fixture.isStable()).toBe(true);
  });

  it('stops with its container', async () => {
    const { fixture } = await mount(List);
    fixture.destroy();
    expect(Resizes.all.map((one) => one.disconnected)).toEqual([true]);
    nextFrame();
  });
});

describe('the box', () => {
  it('reads the left edge, so right to left gives the same variables', async () => {
    const { at, get, render } = await mount(List, (list) =>
      list.options.set([
        { id: 'a', box: '90 0 40 20' },
        { id: 'b', box: '30 0 60 20' },
      ]),
    );
    get('list').setAttribute('dir', 'rtl');
    expect(at()).toBe('90px 0px 40px 20px');
    await render((list) => list.pressed.set('b'));
    expect(at()).toBe('30px 0px 60px 20px');
  });

  it('follows a new size of the item with no glide', async () => {
    const { at, get, instant } = await mount(List);
    nextFrame();
    Resizes.fire();
    expect(instant()).toBe(false);

    get('a').dataset['box'] = '0 0 80 30';
    Resizes.fire();
    expect(at()).toBe('0px 0px 80px 30px');
    expect(instant()).toBe(true);
    nextFrame();
    expect(instant()).toBe(false);
  });

  it('watches the container and the items that are here', async () => {
    const { get, render } = await mount(List);
    expect([...Resizes.all[0].observed].map((element) => element.id)).toEqual(['list', 'a', 'b', 'c']);
    const gone = get('a');
    await render((list) => list.options.set([...OPTIONS.slice(1), { id: 'd', box: '130 0 10 20' }]));
    expect(Resizes.all[0].observed.has(gone)).toBe(false);
    expect([...Resizes.all[0].observed].map((element) => element.id)).toEqual(['list', 'b', 'c', 'd']);
  });

  it('counts from the element the indicator is placed in, over the borders and the scroll of those between', async () => {
    @Component({
      imports: [Highlight, HighlightItem, HighlightIndicator],
      template: `
        <div id="list" t0Highlight>
          <span t0HighlightIndicator></span>
          <div id="section" data-box="10 100 200 50"><button id="a" t0HighlightItem data-pressed data-box="5 6 40 20"></button></div>
        </div>
      `,
    })
    class Sections {}
    vi.spyOn(HTMLElement.prototype, 'offsetParent', 'get').mockImplementation(function (this: HTMLElement) {
      return this.parentElement;
    });
    vi.spyOn(Element.prototype, 'clientTop', 'get').mockImplementation(function (this: Element) {
      return this.id === 'section' ? 2 : 0;
    });
    vi.spyOn(Element.prototype, 'scrollTop', 'get').mockImplementation(function (this: Element) {
      return this.id === 'section' ? 30 : 0;
    });
    const { at } = await mount(Sections);
    expect(at()).toBe('15px 78px 40px 20px');
  });

  it('uses the exact box where nothing is transformed', async () => {
    vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
      return this.id === 'a' ? new DOMRect(0.4, 0.25, 39.6, 20.2) : new DOMRect(0, 0, 400, 20);
    });
    const { at } = await mount(List);
    expect(at()).toBe('0.4px 0.25px 39.6px 20.2px');
  });

  it('is nowhere while the items are not displayed, and then stands on the item with no fade', async () => {
    let displayed = false;
    Object.assign(HTMLElement.prototype, { checkVisibility: () => displayed });
    try {
      const { at, instant, targets } = await mount(List);
      expect(at()).toBe('nowhere');
      expect(targets()).toBe('');
      displayed = true;
      Resizes.fire();
      expect(at()).toBe(A);
      expect(instant()).toBe(true);
    } finally {
      Reflect.deleteProperty(HTMLElement.prototype, 'checkVisibility');
    }
  });

  it('works without ResizeObserver and requestAnimationFrame', async () => {
    vi.stubGlobal('ResizeObserver', undefined);
    vi.stubGlobal('requestAnimationFrame', undefined);
    const { at, instant, render } = await mount(List);
    expect(at()).toBe(A);
    expect(instant()).toBe(false);
    expect(settled).toEqual(['data-instant']);
    await render((list) => list.pressed.set('b'));
    expect(at()).toBe(B);
  });
});

describe('reduced motion', () => {
  afterEach(() => document.documentElement.removeAttribute('style'));

  it('jumps to the next item and fades in there', async () => {
    document.documentElement.style.setProperty('--motion-movement', '0');
    const { at, instant, render } = await mount(List);
    nextFrame();
    settled = [];
    await render((list) => list.pressed.set('b'));
    expect(settled).toEqual(['data-instant data-hidden']);
    expect(at()).toBe(B);
    expect(instant()).toBe(false);
  });

  it('follows a new size of the same item with no fade', async () => {
    document.documentElement.style.setProperty('--motion-movement', '0');
    const { at, get } = await mount(List);
    nextFrame();
    settled = [];
    get('a').dataset['box'] = '0 0 80 30';
    Resizes.fire();
    expect(at()).toBe('0px 0px 80px 30px');
    expect(settled).toEqual([]);
  });
});

describe('as a host directive', () => {
  // A host cannot bind the inputs of its own host directive.
  @Directive({
    selector: '[toolbar]',
    hostDirectives: [Highlight],
    providers: [provideHighlight({ mode: 'hover', itemSelector: '[data-slot=button]' })],
  })
  class Toolbar {}

  it('takes its settings from provideHighlight, and finds items of another component by itemSelector', async () => {
    @Component({
      imports: [Toolbar, HighlightIndicator],
      template: `
        <div id="bar" toolbar>
          <button id="a" data-slot="button" data-box="0 0 40 20"></button>
          <button id="b" data-slot="button" data-box="40 0 60 20"><i id="icon"></i></button>
          <button id="c" data-box="100 0 30 20"></button>
          @if (more()) {
            <button id="d" data-slot="button" data-box="130 0 30 20"></button>
          }
          <span t0HighlightIndicator></span>
        </div>
      `,
    })
    class Page {
      readonly more = signal(false);
    }
    const { at, get, render } = await mount(Page);
    over(get('icon'));
    expect(at()).toBe(B);
    over(get('c'));
    expect(at()).toBe(B);
    await render((page) => page.more.set(true));
    over(get('d'));
    expect(at()).toBe('130px 0px 30px 20px');
    expect([...Resizes.all[0].observed].map((element) => element.id)).toEqual(['bar', 'a', 'b', 'd']);
  });

  it('keeps the settings of the host from a highlight inside it, and the items apart', async () => {
    @Directive({ selector: '[menu]', hostDirectives: [Highlight], providers: [provideHighlight({ mode: 'focus' })] })
    class Menu {}
    @Component({
      imports: [Menu, Highlight, HighlightItem, HighlightIndicator],
      template: `
        <div menu>
          <span t0HighlightIndicator></span>
          <button id="a" t0HighlightItem data-box="0 0 40 20"></button>
          <div id="sub" #inner="t0Highlight" t0Highlight><button id="b" t0HighlightItem data-pressed data-box="40 0 60 20"></button></div>
        </div>
      `,
    })
    class Page {
      readonly inner = viewChild.required<Highlight>('inner');
    }
    const { at, component, get, targets } = await mount(Page);
    expect(component.inner().mode()).toBe('state');
    get('a').focus();
    expect(at()).toBe(A);
    // The trigger of a submenu keeps the highlight while the focus is in the submenu.
    get('b').focus();
    expect(at()).toBe(A);
    expect(targets()).toBe('a');
  });

  it('follows the toggles of a ui-sdk toggle group, and stays off with multiple', async () => {
    @Directive({
      selector: '[group]',
      hostDirectives: [{ directive: ToggleGroupPrimitive, inputs: ['defaultValue', 'multiple'] }, Highlight],
    })
    class Group {
      readonly many = input(false);
      constructor() {
        const highlight = inject(Highlight);
        effect(() => highlight.setDisabled(this.many()));
      }
    }
    @Component({
      imports: [Group, TogglePrimitive, HighlightItem, HighlightIndicator],
      template: `
        <div group [multiple]="many()" [many]="many()" [defaultValue]="['a']">
          <span t0HighlightIndicator></span>
          <button id="a" uiToggle value="a" t0HighlightItem data-box="0 0 40 20"></button>
          <button id="b" uiToggle value="b" t0HighlightItem data-box="40 0 60 20"></button>
        </div>
      `,
    })
    class Page {
      readonly many = signal(false);
    }
    const { at, fixture, get, instant, render, targets } = await mount(Page);
    // The first place and not a fade, so ui-sdk has written data-pressed before the first read.
    expect(at()).toBe(A);
    expect(instant()).toBe(true);
    nextFrame();
    get('b').click();
    await fixture.whenStable();
    expect(get('b')).toHaveAttribute('data-pressed');
    expect(at()).toBe(B);
    expect(instant()).toBe(false);
    await render((page) => page.many.set(true));
    expect(at()).toBe('nowhere');
    expect(targets()).toBe('');
  });
});

describe('on the server', () => {
  it('writes nothing, so an item keeps its own background until the browser takes over', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    const { at, component, get, indicator, targets } = await mount(List, (list) => list.mode.set('hover'));
    over(get('a'));
    component.highlight().refresh();
    expect(at()).toBe('nowhere');
    expect(targets()).toBe('');
    expect(get('list')).not.toHaveAttribute('data-highlight');
    expect(indicator().getAttributeNames()).not.toContain('data-hidden');
    expect(indicator().getAttribute('style')).toBeNull();
    expect(Resizes.all).toEqual([]);
  });
});

it('an item with no highlight around it does nothing', async () => {
  @Component({ imports: [HighlightItem], template: '<button id="a" t0HighlightItem></button>' })
  class Alone {}
  const { get } = await mount(Alone);
  expect(get('a').getAttributeNames()).toEqual(['id', 't0highlightitem']);
});

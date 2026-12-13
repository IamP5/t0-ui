import { Component, PLATFORM_ID, linkedSignal, provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { Presence, presenceList } from './presence';

// jsdom runs no transition and has no `getAnimations`, so each test says what runs on an element.
let running: { finish(): void }[] = [];
const root = document.documentElement;

beforeEach(() => {
  running = [];
  Object.defineProperty(Element.prototype, 'getAnimations', {
    configurable: true,
    value(this: Element) {
      if (!this.matches('[data-ending-style].moves')) return [];
      let finish!: () => void;
      const finished = new Promise<void>((resolve) => (finish = resolve));
      running.push({ finish });
      return [{ playState: 'running', finished, cancel() {}, effect: { target: this, getComputedTiming: () => ({ endTime: 150, activeDuration: 150, delay: 0, progress: 0 }) } }];
    },
  });
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
});
afterEach(() => {
  Reflect.deleteProperty(Element.prototype, 'getAnimations');
  vi.unstubAllGlobals();
  root.removeAttribute('style');
  document.body.replaceChildren();
});

@Component({
  imports: [Presence],
  template: `
    <button id="outside">Outside</button>
    @if (shown()) {
      <p class="moves" style="transition: opacity 100ms" [t0Presence]="open()" [presenceEnter]="enter" (exited)="leave()"><button>Close</button></p>
    }
  `,
})
class Banner {
  enter = true;
  exits = 0;
  readonly open = signal(false);
  readonly shown = linkedSignal<boolean, boolean>({
    source: this.open,
    computation: (open, previous) => open || (previous?.value ?? false),
  });
  leave() {
    this.exits++;
    this.shown.set(false);
  }
}

type Task = { id: string; name?: string };
const tasks = (ids: string) => [...ids].map((id): Task => ({ id }));

@Component({
  imports: [Presence],
  template: `
    <ul>
      @for (row of rows(); track row.item.id) {
        <li class="moves" style="transition: opacity 100ms" [id]="row.item.id" [t0Presence]="row.present" [presenceEnter]="row.added" (exited)="row.done()">
          @if (buttons) {
            <button>Open</button>
            <button class="remove" [disabled]="row.item.name === 'locked'">Remove</button>
          }
        </li>
      }
    </ul>
  `,
})
class List {
  buttons = true;
  readonly tasks = signal<Task[]>(tasks('abc'));
  readonly rows = presenceList(this.tasks, (task) => task.id);
}

async function render<T>(type: new () => T, before?: (instance: T) => void) {
  const fixture = TestBed.createComponent(type);
  before?.(fixture.componentInstance);
  document.body.append(fixture.nativeElement);
  fixture.autoDetectChanges();
  await fixture.whenStable();
  const host: HTMLElement = fixture.nativeElement;
  return { fixture, host, at: fixture.componentInstance, find: (selector: string) => host.querySelector<HTMLElement>(selector) };
}

/** Renders a change and stops before the next frame. */
const tick = () => TestBed.tick();
const finish = async () => {
  for (const animation of running.splice(0)) animation.finish();
  await vi.waitFor(() => expect(document.querySelector('[data-ending-style]')).toBeNull());
};
const entering = (element: Element | null) => element!.hasAttribute('data-starting-style');
const leaving = (element: Element | null) => element!.hasAttribute('data-ending-style') && element!.hasAttribute('inert');

describe('t0Presence', () => {
  it('marks the first frame of an element that enters', async () => {
    const { at, find } = await render(Banner);
    at.open.set(true);
    tick();
    expect(entering(find('p'))).toBe(true);
    await vi.waitFor(() => expect(entering(find('p'))).toBe(false));
    expect(find('p')!.hasAttribute('inert')).toBe(false);
  });

  it('enters without a mark when presenceEnter is off', async () => {
    const { at, find } = await render(Banner, (banner) => (banner.enter = false));
    at.open.set(true);
    tick();
    expect(entering(find('p'))).toBe(false);
  });

  it('keeps a leaving element until its exit has finished, then emits once', async () => {
    const { fixture, at, find } = await render(Banner, (banner) => banner.open.set(true));
    at.open.set(false);
    tick();
    expect(leaving(find('p'))).toBe(true);
    expect(entering(find('p'))).toBe(false);
    await new Promise((resolve) => setTimeout(resolve, 40));
    expect(at.exits).toBe(0);
    await finish();
    await fixture.whenStable();
    expect(at.exits).toBe(1);
    expect(find('p')).toBeNull();
  });

  it('ends a wait that never finishes, after the durations of the style', async () => {
    const { at, find } = await render(Banner, (banner) => banner.open.set(true));
    at.open.set(false);
    tick();
    await vi.waitFor(() => expect(find('p')).toBeNull());
    expect(at.exits).toBe(1);
  });

  it('turns an exit back on the same element, and emits nothing for it', async () => {
    const { at, find } = await render(Banner, (banner) => banner.open.set(true));
    const element = find('p');
    at.open.set(false);
    tick();
    expect(leaving(element)).toBe(true);
    at.open.set(true);
    tick();
    expect(element!.hasAttribute('data-ending-style')).toBe(false);
    expect(element!.hasAttribute('inert')).toBe(false);
    expect(entering(element)).toBe(false);
    for (const animation of running) animation.finish();
    await new Promise((resolve) => setTimeout(resolve, 250));
    expect(at.exits).toBe(0);
    expect(find('p')).toBe(element);

    at.open.set(false);
    tick();
    await finish();
    expect(at.exits).toBe(1);
  });

  it('enters again after an exit that finished on an element its owner keeps', async () => {
    const { at, find } = await render(Banner, (banner) => banner.open.set(true));
    at.leave = () => at.exits++;
    const element = find('p');
    at.open.set(false);
    tick();
    await finish();
    at.open.set(true);
    tick();
    expect(find('p')).toBe(element);
    expect(entering(element)).toBe(true);
    expect(element!.hasAttribute('inert')).toBe(false);
  });

  it('emits at once, with no attribute, where the motion speed is 0', async () => {
    root.style.setProperty('--motion-speed', '0');
    const { at, find } = await render(Banner);
    at.open.set(true);
    tick();
    expect(entering(find('p'))).toBe(false);
    const seen: boolean[] = [];
    const leave = at.leave.bind(at);
    at.leave = () => (seen.push(leaving(find('p'))), leave());
    at.open.set(false);
    tick();
    expect(seen).toEqual([false]);
    expect(find('p')).toBeNull();
  });

  it('emits at once for an element that is created not present', async () => {
    const { at, find } = await render(Banner, (banner) => banner.shown.set(true));
    expect(at.exits).toBe(1);
    expect(find('p')).toBeNull();
  });

  it('stops the exit of an element its owner destroys', async () => {
    const { fixture, at } = await render(Banner, (banner) => banner.open.set(true));
    at.open.set(false);
    tick();
    fixture.destroy();
    for (const animation of running) animation.finish();
    await new Promise((resolve) => setTimeout(resolve, 250));
    expect(at.exits).toBe(0);
  });

  it('takes the bare attribute as present', async () => {
    @Component({ imports: [Presence], template: '<p t0Presence (exited)="exits = exits + 1">Here</p>' })
    class Bare {
      exits = 0;
    }
    expect((await render(Bare)).at.exits).toBe(0);
  });

  it('emits at once, with no attribute, where the page has no requestAnimationFrame', async () => {
    vi.stubGlobal('requestAnimationFrame', undefined);
    const { at, find } = await render(Banner);
    at.open.set(true);
    tick();
    expect(entering(find('p'))).toBe(false);
    at.open.set(false);
    tick();
    expect(at.exits).toBe(1);
    expect(find('p')).toBeNull();
  });

  it('writes no attribute on the server', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    const { at, find } = await render(Banner, (banner) => banner.open.set(true));
    expect(entering(find('p'))).toBe(false);
    at.open.set(false);
    tick();
    expect(leaving(find('p'))).toBe(false);
    expect(at.exits).toBe(0);
  });
});

describe('focus of a leaving element', () => {
  const remove = (id: string) => document.querySelector<HTMLElement>(`#${id} .remove`)!;
  /** The focus at the moment the element turns inert. */
  const focusAtInert = (element: Element) => {
    const seen: (Element | null)[] = [];
    const set = element.setAttribute.bind(element);
    element.setAttribute = (name, value) => (name === 'inert' && seen.push(document.activeElement), set(name, value));
    const toggle = element.toggleAttribute.bind(element);
    element.toggleAttribute = (name, force) => (name === 'inert' && force !== false && seen.push(document.activeElement), toggle(name, force));
    return seen;
  };

  it('goes to the same control of the next row, before the row is inert', async () => {
    const { at } = await render(List);
    const seen = focusAtInert(document.querySelector('#a')!);
    remove('a').focus();
    at.tasks.set(tasks('bc'));
    tick();
    expect(document.activeElement).toBe(remove('b'));
    expect(leaving(document.querySelector('#a'))).toBe(true);
    for (const element of seen) expect(element).toBe(remove('b'));
  });

  it('skips a sibling that leaves too, and falls back to the one before', async () => {
    const { at } = await render(List);
    remove('b').focus();
    at.tasks.set(tasks('a'));
    tick();
    expect(document.activeElement).toBe(remove('a'));
  });

  it('takes another control where the same one is disabled', async () => {
    const { at } = await render(List);
    remove('a').focus();
    at.tasks.set([{ id: 'b', name: 'locked' }, { id: 'c' }]);
    tick();
    expect(document.activeElement).toBe(document.querySelector('#b button'));
  });

  it('goes to the parent when no row stays, and gives its tabindex back on blur', async () => {
    const { at, find } = await render(List);
    remove('b').focus();
    at.tasks.set([]);
    tick();
    const list = find('ul')!;
    expect(document.activeElement).toBe(list);
    expect(list.getAttribute('tabindex')).toBe('-1');
    list.blur();
    expect(list.hasAttribute('tabindex')).toBe(false);
  });

  it('goes to a row that has no control', async () => {
    const { at, find } = await render(List, (list) => (list.buttons = false));
    find('#b')!.tabIndex = -1;
    find('#b')!.focus();
    at.tasks.set(tasks('ac'));
    tick();
    expect(document.activeElement).toBe(find('#c'));
  });

  it('stays where a handler moved it, and where it was outside', async () => {
    const { at, find } = await render(Banner, (banner) => banner.open.set(true));
    find('#outside')!.focus();
    at.open.set(false);
    tick();
    expect(document.activeElement).toBe(find('#outside'));
  });

  it('moves at speed 0 too', async () => {
    root.style.setProperty('--motion-speed', '0');
    const { at, find } = await render(List);
    remove('a').focus();
    at.tasks.set(tasks('bc'));
    tick();
    expect(find('#a')).toBeNull();
    expect(document.activeElement).toBe(remove('b'));
  });
});

describe('presenceList', () => {
  const list = (ids: string) => {
    const items = signal(tasks(ids));
    const rows = presenceList(items, (task) => task.id);
    /** Each id, in brackets while it leaves. */
    const order = () => rows().map((row) => (row.present ? row.item.id : `[${row.item.id}]`)).join('');
    return { items, rows, order, row: (id: string) => rows().find((row) => row.item.id === id)! };
  };

  it('keeps a removed item in its place until done', () => {
    const { items, order, row } = list('abcd');
    expect(order()).toBe('abcd');
    items.set(tasks('ad'));
    expect(order()).toBe('a[b][c]d');
    row('b').done();
    expect(order()).toBe('a[c]d');
    row('c').done();
    expect(order()).toBe('ad');
  });

  it.each([
    ['abc', 'bc', '[a]bc'],
    ['abc', 'ab', 'ab[c]'],
    ['abc', '', '[a][b][c]'],
    ['abc', 'axc', 'a[b]xc'],
    ['abc', 'ca', 'ca[b]'],
    ['ab', 'xy', '[a][b]xy'],
  ])('from %s to %s shows %s', (from, to, shown) => {
    const { items, order } = list(from);
    order();
    items.set(tasks(to));
    expect(order()).toBe(shown);
  });

  it('keeps the order of items that leave one after the other', () => {
    const { items, order } = list('abcd');
    order();
    items.set(tasks('acd'));
    order();
    items.set(tasks('ad'));
    expect(order()).toBe('a[b][c]d');
  });

  it('takes an item back, and ignores done for an item in the list', () => {
    const { items, order, row } = list('abc');
    order();
    items.set(tasks('ac'));
    expect(order()).toBe('a[b]c');
    items.set(tasks('abc'));
    expect(order()).toBe('abc');
    row('b').done();
    expect(order()).toBe('abc');
  });

  it('holds the last value of a leaving item, and the new value of one that stays', () => {
    const { items, rows } = list('');
    items.set([{ id: 'a', name: 'old' }, { id: 'b', name: 'old' }]);
    rows();
    items.set([{ id: 'a', name: 'new' }]);
    expect(rows().map((row) => row.item.name)).toEqual(['new', 'old']);
  });

  it('keeps the row object of an item that did not change', () => {
    const { items, rows } = list('ab');
    const [first] = rows();
    items.update((before) => [before[0]!]);
    expect(rows()[0]).toBe(first);
  });

  it('says which items came after the first read', () => {
    const { items, row } = list('a');
    expect(row('a').added).toBe(false);
    items.set(tasks('ab'));
    expect([row('a').added, row('b').added]).toEqual([false, true]);
  });

  it('renders, enters and removes rows through t0Presence', async () => {
    const { fixture, at, find, host } = await render(List);
    expect(host.querySelector('[data-starting-style]')).toBeNull();
    const c = find('#c');
    at.tasks.set(tasks('acd'));
    tick();
    expect([...host.querySelectorAll('li')].map((row) => row.id)).toEqual(['a', 'b', 'c', 'd']);
    expect([leaving(find('#b')), leaving(find('#a')), entering(find('#d')), entering(find('#a'))]).toEqual([true, false, true, false]);
    await finish();
    await fixture.whenStable();
    expect([...host.querySelectorAll('li')].map((row) => row.id)).toEqual(['a', 'c', 'd']);
    expect(find('#c')).toBe(c);
  });
});

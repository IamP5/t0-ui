import { Component, LOCALE_ID, PLATFORM_ID, provideZonelessChangeDetection, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { CountUp, TextSplit } from './text';

/** Frames that run when the test says so, at the times it says. */
let now: number;
let frames: Map<number, FrameRequestCallback>;

function frame(ms: number) {
  now += ms;
  const due = [...frames.values()];
  frames.clear();
  due.forEach((callback) => callback(now));
}

beforeEach(() => {
  now = 5000;
  frames = new Map();
  let id = 0;
  vi.spyOn(performance, 'now').mockImplementation(() => now);
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    frames.set(++id, callback);
    return id;
  });
  vi.stubGlobal('cancelAnimationFrame', (handle: number) => frames.delete(handle));
  TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] });
});
afterEach(() => {
  TestBed.resetTestingModule();
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  document.body.replaceChildren();
});

async function render<T>(type: new () => T, set: (host: T) => void = () => {}) {
  const fixture = TestBed.createComponent(type);
  set(fixture.componentInstance);
  document.body.append(fixture.nativeElement);
  fixture.detectChanges();
  const root = fixture.nativeElement as HTMLElement;
  return {
    fixture,
    host: fixture.componentInstance,
    spoken: root.querySelector('.sr-only') as HTMLElement,
    drawn: root.querySelector('[aria-hidden=true]') as HTMLElement,
    set: (change: () => void) => (change(), fixture.detectChanges()),
  };
}

@Component({ imports: [TextSplit], template: `<p t0TextSplit [text]="text()" [by]="by()"></p>` })
class Split {
  readonly text = signal('Built to move.');
  readonly by = signal<'char' | 'word' | 'line'>('word');
}

describe('TextSplit', () => {
  const pieces = (drawn: Element) => [...drawn.querySelectorAll<HTMLElement>('[style]')];
  const texts = (drawn: Element) => pieces(drawn).map((piece) => piece.textContent);
  const splitOf = async (text: string, by: 'char' | 'word' | 'line') =>
    render(Split, (host) => (host.text.set(text), host.by.set(by)));

  it('says the whole text once, and hides the pieces from a screen reader', async () => {
    const { spoken, drawn, fixture } = await render(Split);
    expect(spoken.textContent).toBe('Built to move.');
    expect(drawn.textContent).toBe('Built to move.');
    expect(drawn.parentElement!.children).toHaveLength(2);
    expect((fixture.nativeElement as HTMLElement).querySelector('[aria-label], [role]')).toBeNull();
  });

  it('numbers the words, and leaves the spaces between them as they were written', async () => {
    const { drawn } = await splitOf('Well,  “it” moves\nnow', 'word');
    expect(texts(drawn)).toEqual(['Well,', '“it”', 'moves', 'now']);
    expect(pieces(drawn).map((piece) => piece.style.getPropertyValue('--motion-index'))).toEqual(['0', '1', '2', '3']);
    expect(drawn.textContent).toBe('Well,  “it” moves\nnow');
    expect(pieces(drawn)[0]!.className.split(' ').sort()).toEqual(['inline-block', 'motion-enter', 'motion-fade', 'motion-slide']);
  });

  it('finds the words of a script without spaces, and keeps punctuation with its word', async () => {
    const { drawn } = await splitOf('今日は「良い」天気です。', 'word');
    const found = texts(drawn);
    expect(found.join('')).toBe('今日は「良い」天気です。');
    expect(found.length).toBeGreaterThan(3);
    expect(found).toContain('「良い」');
    expect(found.at(-1)).toMatch(/[^。]。$/);
  });

  it('keeps the characters of a word in one box, and a character of several code points whole', async () => {
    const { drawn } = await splitOf('Hé 👩‍👩‍👧', 'char');
    expect([...drawn.children].map((box) => [box.className, texts(box)])).toEqual([
      ['inline-block', ['H', 'é']],
      ['inline-block', ['👩‍👩‍👧']],
    ]);
    expect(pieces(drawn).map((piece) => piece.style.getPropertyValue('--motion-index'))).toEqual(['0', '1', '2']);
  });

  it.each([
    ['Arabic', 'سلام دنیا', ['سلام', 'دنیا'], 'rtl'],
    ['Devanagari', 'नमस्ते जग', ['नमस्ते', 'जग'], 'ltr'],
    ['Hebrew with a number', 'גל 12 ב3', ['ג', 'ל', '1', '2', 'ב3'], 'rtl'],
    ['Latin beside Devanagari', 'Hi जग', ['H', 'i', 'जग'], 'ltr'],
    ['two directions', 'Say שלום twice', ['Say שלום twice'], null],
  ])('splits %s into characters only where the letters stand alone', async (_, text, expected, dir) => {
    const { drawn } = await splitOf(text, 'char');
    expect(texts(drawn)).toEqual(expected);
    expect(drawn.getAttribute('dir')).toBe(dir);
    expect(drawn.textContent).toBe(text);
  });

  it('keeps the digits of a number from left to right in any text', async () => {
    const { drawn } = await splitOf('גל 12', 'char');
    expect([...drawn.children].map((box) => box.getAttribute('dir'))).toEqual([null, 'ltr']);
  });

  it('splits into the lines that were written', async () => {
    const { drawn } = await splitOf('One line\r\n\nשלום three', 'line');
    expect(texts(drawn)).toEqual(['One line', '', 'שלום three']);
    expect(pieces(drawn)[0]!.className.split(' ')).toEqual(expect.arrayContaining(['block', 'min-h-lh']));
    expect(drawn.getAttribute('dir')).toBeNull();
  });

  it('gives words, and the whole text where there are no spaces, without Intl.Segmenter', async () => {
    vi.stubGlobal('Intl', { ...Intl, Segmenter: undefined, NumberFormat: Intl.NumberFormat });
    expect(texts((await splitOf('Built to', 'char')).drawn)).toEqual(['Built', 'to']);
    expect(texts((await splitOf('今日は良い天気', 'word')).drawn)).toEqual(['今日は良い天気']);
  });

  it('draws nothing for an empty text', async () => {
    const { drawn } = await splitOf('', 'word');
    expect(drawn.children).toHaveLength(0);
  });

  it.each(['word', 'char'] as const)('creates only the %s pieces that changed', async (by) => {
    const { drawn, set, host } = await splitOf('move it', by);
    const before = pieces(drawn);
    set(() => host.text.set('move at'));
    const after = pieces(drawn);
    expect(after).toHaveLength(before.length);
    expect(after.map((piece, i) => piece === before[i])).toEqual(by === 'word' ? [true, false] : [true, true, true, true, false, true]);
    expect(drawn.textContent).toBe('move at');
  });

  it('takes other classes for the pieces', async () => {
    @Component({ imports: [TextSplit], template: `<p t0TextSplit text="a b" pieceClass="motion-enter motion-blur"></p>` })
    class Other {}
    const { drawn } = await render(Other);
    expect(pieces(drawn)[1]!.className.split(' ').sort()).toEqual(['inline-block', 'motion-blur', 'motion-enter']);
  });

  it('draws the same pieces on the server', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    const { drawn, spoken } = await splitOf('Built to move', 'word');
    expect(texts(drawn)).toEqual(['Built', 'to', 'move']);
    expect(spoken.textContent).toBe('Built to move');
  });
});

@Component({
  imports: [CountUp],
  template: `<div [style]="motion()"><p t0CountUp [value]="value()" [start]="start()" [format]="format()"></p></div>`,
})
class Counter {
  readonly motion = signal('');
  readonly value = signal(1200);
  readonly start = signal(true);
  readonly format = signal<Intl.NumberFormatOptions>({});
}

describe('CountUp', () => {
  const numberIn = (el: Element) => Number(el.textContent!.replace(/[^\d.-]/g, ''));

  /** A count starts with the first frame that comes. */
  const begin = () => frame(0);
  /** Runs a frame every 10ms to the end and gives what each showed. */
  function play(drawn: Element): string[] {
    const seen: string[] = [];
    begin();
    while (frames.size) {
      frame(10);
      seen.push(drawn.textContent!);
    }
    return seen;
  }

  it('draws the first value as it is', async () => {
    const { spoken, drawn } = await render(Counter);
    expect([spoken.textContent, drawn.textContent]).toEqual(['1,200', '1,200']);
    expect(drawn.className).toBe('tabular-nums');
    expect(frames.size).toBe(0);
  });

  it('counts from 0 when start turns on, and shows the value until then', async () => {
    const { spoken, drawn, set, host } = await render(Counter, (host) => host.start.set(false));
    expect(drawn.textContent).toBe('1,200');
    set(() => host.start.set(true));
    expect(drawn.textContent).toBe('0');
    expect(spoken.textContent).toBe('1,200');

    const seen = play(drawn);
    expect(seen).toHaveLength(45);
    expect(seen.at(-1)).toBe('1,200');
    const numbers = seen.map((text) => Number(text.replace(',', '')));
    expect(numbers).toEqual([...numbers].sort((a, b) => a - b));
    // It decelerates: more than 80% of the way after a third of the time.
    expect(numbers[14]).toBeGreaterThan(960);
    expect(numbers[14]).toBeLessThan(1200);
  });

  it('counts from the old value to the new one, down too, while a screen reader has the new one', async () => {
    const { spoken, drawn, set, host } = await render(Counter);
    set(() => host.value.set(200));
    expect([spoken.textContent, drawn.textContent]).toEqual(['200', '1,200']);
    begin();
    frame(100);
    expect(numberIn(drawn)).toBeGreaterThan(200);
    expect(numberIn(drawn)).toBeLessThan(1200);
    play(drawn);
    expect(drawn.textContent).toBe('200');
  });

  it('starts at its first number however late the first frame comes', async () => {
    const { drawn, set, host } = await render(Counter);
    set(() => host.value.set(0));
    frame(2000);
    expect(drawn.textContent).toBe('1,200');
    frame(10);
    expect(numberIn(drawn)).toBeGreaterThan(600);
    expect(numberIn(drawn)).toBeLessThan(1200);
  });

  it('goes on from the number on the screen when the value changes in the middle', async () => {
    const { drawn, set, host } = await render(Counter);
    set(() => host.value.set(2000));
    begin();
    frame(50);
    const middle = drawn.textContent;
    set(() => host.value.set(0));
    expect(drawn.textContent).toBe(middle);
    expect(frames.size).toBe(1);
    expect(play(drawn)).toHaveLength(45);
    expect(drawn.textContent).toBe('0');
  });

  it('shows the value when start turns off in the middle, and counts from 0 when it turns on again', async () => {
    const { drawn, set, host } = await render(Counter);
    set(() => host.value.set(2000));
    begin();
    frame(50);
    set(() => host.start.set(false));
    expect([drawn.textContent, frames.size]).toEqual(['2,000', 0]);
    set(() => host.value.set(3000));
    expect([drawn.textContent, frames.size]).toEqual(['3,000', 0]);
    set(() => host.start.set(true));
    expect(drawn.textContent).toBe('0');
  });

  it('shows the decimals of the end in every step, and no negative zero', async () => {
    const { drawn, set, host } = await render(Counter, (host) => {
      host.format.set({ style: 'currency', currency: 'USD' });
      host.value.set(-1);
    });
    expect(drawn.textContent).toBe('-$1.00');
    set(() => host.value.set(12.5));
    for (const text of play(drawn)) expect(text).toMatch(/^-?\$\d+\.\d\d$/);

    set(() => (host.format.set({}), host.value.set(-3)));
    play(drawn);
    set(() => host.value.set(3));
    const seen = play(drawn);
    expect(seen).not.toContain('-0');
    expect(new Set(seen.map((text) => Number.isInteger(Number(text))))).toEqual(new Set([true]));
  });

  it('leaves the digits to a notation that shortens the number', async () => {
    const { drawn, set, host } = await render(Counter, (host) => (host.format.set({ notation: 'compact' }), host.value.set(0)));
    set(() => host.value.set(1200));
    const seen = play(drawn);
    expect(seen.at(-1)).toBe('1.2K');
    expect(seen.filter((text) => /^\d\d+\./.test(text))).toEqual([]);
  });

  it('goes on in the new format when the format changes in the middle', async () => {
    const { drawn, set, host } = await render(Counter, (host) => host.value.set(0));
    set(() => host.value.set(100));
    begin();
    frame(50);
    const middle = drawn.textContent;
    set(() => host.format.set({ style: 'unit', unit: 'percent' }));
    expect(drawn.textContent).toBe(`${middle}%`);
    frame(400);
    expect([drawn.textContent, frames.size]).toEqual(['100%', 0]);
  });

  it('formats in the language of LOCALE_ID', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: LOCALE_ID, useValue: 'de' }] });
    expect((await render(Counter)).drawn.textContent).toBe('1.200');
  });

  it('takes its time and its curve from the motion variables', async () => {
    const { drawn, set, host } = await render(Counter, (host) => {
      host.value.set(0);
      host.motion.set('--motion-speed: 2; --motion-duration-slower: .1s; --motion-ease-decelerate: cubic-bezier(0, 0, 1, 1)');
    });
    set(() => host.value.set(100));
    begin();
    frame(100);
    expect(drawn.textContent).toBe('50');
    frame(100);
    expect([drawn.textContent, frames.size]).toEqual(['100', 0]);
  });

  it.each([
    ['still', '--motion-movement: 0'],
    ['instant', '--motion-speed: 0'],
  ])('shows the new value at once while the motion is %s', async (_, style) => {
    const { drawn, set, host } = await render(Counter, (host) => host.motion.set(style));
    set(() => host.value.set(2000));
    expect([drawn.textContent, frames.size]).toEqual(['2,000', 0]);
  });

  it('shows a value that has no way to it at once', async () => {
    const { drawn, set, host } = await render(Counter);
    set(() => host.value.set(Infinity));
    expect(drawn.textContent).toBe('∞');
    set(() => host.value.set(5));
    expect([drawn.textContent, frames.size]).toEqual(['5', 0]);
  });

  it('shows the new value at once without requestAnimationFrame', async () => {
    vi.stubGlobal('requestAnimationFrame', undefined);
    vi.stubGlobal('cancelAnimationFrame', undefined);
    const { drawn, set, host, fixture } = await render(Counter);
    set(() => host.value.set(2000));
    expect(drawn.textContent).toBe('2,000');
    fixture.destroy();
  });

  it('stops with its element', async () => {
    const { set, host, fixture } = await render(Counter);
    set(() => host.value.set(2000));
    expect(frames.size).toBe(1);
    fixture.destroy();
    expect(frames.size).toBe(0);
  });

  it('draws the value and starts nothing on the server', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    const { spoken, drawn, set, host } = await render(Counter, (host) => host.start.set(false));
    set(() => host.start.set(true));
    expect([spoken.textContent, drawn.textContent, frames.size]).toEqual(['1,200', '1,200', 0]);
  });
});

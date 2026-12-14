import { PLATFORM_ID, signal } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { createAgent } from '@ui-sdk/angular/agent';
import { TextReveal } from './text-reveal';

const imports = [TextReveal];
const agent = createAgent();
const heading = () => screen.getByRole('heading');
const pieces = () => [...heading().querySelectorAll<HTMLElement>('[aria-hidden="true"] [style]')];

/** Answers for the browser, as it does on the first frame and after a scroll. */
function stubObserver() {
  const answers: ((top: number) => void)[] = [];
  vi.stubGlobal(
    'IntersectionObserver',
    class {
      constructor(readonly callback: (entries: unknown[]) => void, readonly options: { readonly rootMargin: string }) {}
      observe(target: Element) {
        answers.push((top) =>
          this.callback([{ target, isIntersecting: top < 700, boundingClientRect: { top, left: 0, right: 100, bottom: top + 40 }, rootBounds: { top: 0, bottom: 700 } }]),
        );
      }
      unobserve() {}
      disconnect() {}
    },
  );
  return (top: number) => answers.slice().forEach((answer) => answer(top));
}

afterEach(() => vi.unstubAllGlobals());

describe('TextReveal', () => {
  it('reads as one text, and draws the parts for the eye alone', async () => {
    await render('<h2 t0TextReveal text="Built to move"></h2>', { imports });
    expect(heading()).toHaveAccessibleName('Built to move');
    expect(pieces().map((piece) => piece.textContent)).toEqual(['Built', 'to', 'move']);
  });

  it('leaves a headline alone that is on the screen at load', async () => {
    const place = stubObserver();
    await render('<h2 t0TextReveal text="Built to move"></h2>', { imports });
    place(100);
    expect(heading()).not.toHaveAttribute('data-reveal');
  });

  it('holds a headline that starts below the screen, and shows it when it comes into view', async () => {
    const place = stubObserver();
    await render('<h2 t0TextReveal text="Built to move"></h2>', { imports });
    place(2000);
    expect(heading()).toHaveAttribute('data-reveal', 'pending');
    place(300);
    expect(heading()).toHaveAttribute('data-reveal', 'shown');
  });

  it('passes its margin on', async () => {
    const margins: string[] = [];
    vi.stubGlobal('IntersectionObserver', class {
      constructor(_: unknown, options: { readonly rootMargin: string }) { margins.push(options.rootMargin); }
      observe() {}
      unobserve() {}
      disconnect() {}
    });
    await render('<h2 t0TextReveal margin="50px" text="Built to move"></h2>', { imports });
    expect(margins).toEqual(['50px']);
  });

  it('plays again from the start', async () => {
    await render('<h2 t0TextReveal #headline="t0TextReveal" text="Built to move"></h2><button (click)="headline.replay()">Again</button>', { imports });
    const animation = { currentTime: 900, play: vi.fn() };
    const all = vi.fn(() => [animation]);
    Object.assign(heading(), { getAnimations: all });
    screen.getByRole('button').click();
    expect(heading()).toHaveAttribute('data-reveal', 'shown');
    expect(all).toHaveBeenCalledWith({ subtree: true });
    expect([animation.currentTime, animation.play.mock.calls.length]).toEqual([0, 1]);
  });

  it('keeps the parts that stay when the text changes', async () => {
    const text = signal('Made in Lisbon');
    const { fixture } = await render('<h2 t0TextReveal [text]="text()"></h2>', { imports, componentProperties: { text } });
    const before = pieces();
    text.set('Made in Porto');
    await fixture.whenStable();
    expect(pieces().map((piece, index) => piece === before[index])).toEqual([true, true, false]);
    expect(heading()).toHaveAccessibleName('Made in Porto');
  });

  it('takes the classes of the app', async () => {
    await render('<h2 t0TextReveal text="Built to move" class="text-4xl"></h2>', { imports });
    expect(heading()).toHaveClass('text-4xl', 'group/text-reveal');
  });

  it('shows the whole headline on the server', async () => {
    await render('<h2 t0TextReveal text="Built to move"></h2>', { imports, providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    expect(heading()).not.toHaveAttribute('data-reveal');
    expect(pieces()).toHaveLength(3);
  });

  it('is text to an agent, and no control', async () => {
    await render('<h2 t0TextReveal text="Built to move"></h2>', { imports });
    expect(agent.snapshot().filter((entry) => !entry.offPage)).toEqual([]);
  });
});

// `ng test docs` runs the spec files of one worker in one page, so what a test does to the page
// reaches every file after it. This pins one such thing: a test that fakes the clock must leave the
// page's animation frames running. When they stop, each later test that waits for a frame, as
// `settle()` of ui-sdk does after a popup opens, runs into its 30 s timeout.

/** Says whether the page still runs a frame it is asked for, within a second of real time. */
const nextFrame = (): Promise<'a frame' | 'no frame'> =>
  new Promise((resolve) => {
    const late = setTimeout(() => resolve('no frame'), 1000);
    requestAnimationFrame(() => {
      clearTimeout(late);
      resolve('a frame');
    });
  });

// Each way a spec of this project fakes the clock, and one that leaves every timer but the interval alone.
const CLOCKS: readonly (readonly [what: string, config: Parameters<typeof vi.useFakeTimers>[0]])[] = [
  ['every timer', undefined],
  ['every timer, advancing with real time', { shouldAdvanceTime: true }],
  ['setInterval alone', { toFake: ['setInterval', 'clearInterval'] }],
];

describe('the animation frames of the page', () => {
  it('run before any clock is faked', async () => {
    expect(await nextFrame()).toBe('a frame');
  });

  // jsdom moves focus off an element that cannot hold it any more on its next frame, so a focus
  // change alone makes it ask for one. The recorded streams of the trace demos do this: they press
  // a button on a fake clock and never advance that clock again.
  it.each(CLOCKS)('still run after a test moved focus while it faked %s', async (_what, config) => {
    const button = document.body.appendChild(document.createElement('button'));
    vi.useFakeTimers(config);
    try {
      button.focus();
      expect(document.activeElement).toBe(button);
    } finally {
      vi.useRealTimers();
      button.remove();
    }
    expect(await nextFrame()).toBe('a frame');
  });
});

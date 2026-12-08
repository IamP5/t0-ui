// jsdom runs the page's animation frames, and moves focus off an element that can no longer hold
// it, from one Node interval. It starts the interval with the global `setInterval` when a frame or
// a focus change asks for one and none is running, and clears it when nothing is left to do.
//
// `vi.useFakeTimers()` replaces that global. An interval that starts on a fake clock stops when the
// test goes back to real timers. jsdom still holds its id, so it never starts another, and no frame
// runs again on that page. `ng test` runs the spec files of one worker in one page, so each later
// test that waits for a frame, in whichever file comes next, runs into its timeout.
//
// One frame callback that asks for the next frame keeps the interval running, on the real clock,
// from before the first test. jsdom then has no reason to start or clear it while a clock is faked.

const KEPT = Symbol.for('t0-ui/testing/frames');

/** Keeps the animation frames of the page running for as long as the page lives. Call it from a setup file. */
export function keepFramesRunning(): void {
  const page = document as Document & { [KEPT]?: true };
  if (page[KEPT]) return;
  page[KEPT] = true;
  const request = requestAnimationFrame;
  const next = () => void request(next);
  next();
}

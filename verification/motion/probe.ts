// What every page of the motion tests has as `window.probe`. Playwright sends `install` to the page
// as text, so it uses nothing of this file but types.

export interface Probe {
  /** Resolves once the browser has drawn what is in the page now. */
  drawn(): Promise<void>;
  /** Resolves right after the next frame is drawn. To read a value on each frame, use `rest` or `record`. */
  frame(): Promise<void>;
  wait(ms: number): Promise<void>;
  /**
   * Makes every frame take at least this long from now on, as a slow phone does. Two motions that
   * belong together and take their start from different clocks come apart then, on any machine.
   */
  late(ms: number): void;
  /** What `read` gives in each frame of the next `ms`. */
  record<T>(read: () => T, ms: number): Promise<T[]>;
  /**
   * What `read` gives in each frame until it stays the same, with repeats left out. So the first is
   * how it starts and the last is how it ends, however slow the machine is. `read` only reads: in
   * WebKit it may run twice for one value.
   */
  rest<T>(read: () => T): Promise<T[]>;
  /** Starts to read in each frame, as `rest` does, until `stop` is called and the value stays the same. For `watch` of `hand.ts`. */
  roll<T>(read: () => T): { stop(): Promise<T[]> };
  /** The clock of the pointer, for `grab` of `hand.ts`. */
  readonly hand: {
    /** From the next press on, the times of the pointer events are those of `pace` and `wait`. */
    take(): void;
    /** How long the pointer takes for each pixel, in ms. */
    pace(msPerPixel: number): void;
    wait(ms: number): void;
    /** Gives the pointer events the time of the machine again. */
    drop(): void;
  };
  /** The element with this id. */
  at(id: string): HTMLElement;
  /** Its box, rounded to a tenth of a pixel. */
  box(id: string): { readonly x: number; readonly y: number; readonly width: number; readonly height: number };
  /** The names of the properties that started a transition on it since the last call. */
  transitions(id: string): string[];
}

export function install(): void {
  const started: { readonly target: EventTarget | null; readonly property: string }[] = [];
  document.addEventListener('transitionrun', (event) => started.push({ target: event.target, property: event.propertyName }), true);

  // Pointer events keep a time of their own while a hand of `hand.ts` holds the mouse, because the
  // velocity trackers of ui-sdk read `timeStamp`. This listener is on the window before the page has
  // any other, so every handler sees that time.
  let hand: { time: number | undefined; pace: number; x: number; y: number } | undefined;
  const stamp = (event: Event) => {
    if (!hand) return;
    const { clientX: x, clientY: y } = event as MouseEvent;
    if (event.type === 'pointerdown') Object.assign(hand, { time: event.timeStamp, x, y });
    if (hand.time === undefined) return;
    // By the distance and not by the event, because a browser can make one event of two moves.
    hand.time += Math.hypot(x - hand.x, y - hand.y) * hand.pace;
    Object.assign(hand, { x, y });
    Object.defineProperty(event, 'timeStamp', { value: hand.time });
    // The moves in it carry the time of the machine.
    if ('getCoalescedEvents' in event) Object.defineProperty(event, 'getCoalescedEvents', { value: () => [] });
  };
  for (const button of ['down', 'move', 'up']) for (const device of ['pointer', 'mouse']) addEventListener(device + button, stamp, true);

  const webkit = /AppleWebKit/.test(navigator.userAgent) && !/Chrome/.test(navigator.userAgent);
  /**
   * When a motion of a property such as `translate` has run out and WebKit has not drawn its last
   * frame yet, WebKit answers a script with the value of its first frame. It does not draw that: of
   * 120 motions with frames of 60ms a script read it in each, and a video shows it in none. What is
   * read before this is called is right when it gives false, because the clock only goes on.
   */
  const misread = () =>
    webkit &&
    document.getAnimations().some(({ timeline, playState, startTime, playbackRate, effect }) => {
      if (timeline !== document.timeline) return false;
      const { endTime, fill } = (effect as KeyframeEffect).getComputedTiming();
      // One with a fill stays on the list when it is done.
      if (startTime === null || (playState !== 'running' && fill !== 'none')) return false;
      if (performance.now() + 1 < Number(startTime) + Number(endTime) / playbackRate) return false;
      // The properties WebKit gives to the compositor.
      return (effect as KeyframeEffect).getKeyframes().some((frame) => ['translate', 'scale', 'rotate', 'transform', 'opacity', 'filter'].some((property) => property in frame));
    });
  const soon = (run: () => void) => {
    const channel = new MessageChannel();
    channel.port1.onmessage = run;
    channel.port2.postMessage(0);
  };
  const frame = async () => {
    do await new Promise<void>((done) => requestAnimationFrame(() => soon(done)));
    while (misread());
  };
  /**
   * What `read` gives in the frame the browser draws next, once the scripts of the frame are done. A
   * new observer is told last, after those of the page, which may still set a size. After the frame
   * is too late: a timer of the page that was waiting runs first, and changes what is not drawn yet.
   */
  const sample = <T>(read: () => T): Promise<T> =>
    new Promise((done, fail) =>
      requestAnimationFrame(() => {
        const observer = new ResizeObserver(() => {
          observer.disconnect();
          try {
            const value = read();
            const again = misread();
            soon(() => done(again ? sample(read) : value));
          } catch (error) {
            fail(error as Error);
          }
        });
        observer.observe(document.documentElement);
      }),
    );
  const round = (value: number) => Math.round(value * 10) / 10;
  const at = (id: string) => {
    const element = document.getElementById(id);
    if (!element) throw new Error(`The page has no #${id}.`);
    return element;
  };

  /** The motions that are on and end by themselves. One that follows the scroll runs on another timeline, and is always on. */
  const moving = () =>
    document
      .getAnimations()
      .filter(({ timeline, playState, effect }) => timeline === document.timeline && playState === 'running' && effect!.getComputedTiming().endTime !== Infinity);

  /** Reads in each frame until the value stays the same, and no sooner than `stopped` says. */
  const roll = async <T>(read: () => T, stopped: () => boolean) => {
    const values = [read()];
    const same = (a: T, b: T) => JSON.stringify(a) === JSON.stringify(b);
    let limit = performance.now() + 12_000;
    let changed = performance.now();
    let frames = 0;
    // At both ends of a slow motion a value may not change for a while. So the motions that were on at
    // its last change have to be over, and before the first change those that are on now.
    let on: Animation[] | undefined;
    const still = () => !(on ?? moving()).some(({ playState }) => playState === 'running');
    while (!stopped() || performance.now() - changed < 250 || frames < 10 || !still()) {
      const value = await sample(read);
      // What the test does before it stops the reading takes the time it takes.
      if (!stopped()) [limit, changed, frames] = [performance.now() + 12_000, performance.now(), 0];
      if (performance.now() > limit) throw new Error(`It did not come to rest: ${JSON.stringify(values.slice(-5))}`);
      frames++;
      if (same(value, values.at(-1)!)) continue;
      values.push(value);
      changed = performance.now();
      frames = 0;
      on = moving();
    }
    return values;
  };

  globalThis.probe = {
    at,
    frame,
    async drawn() {
      await frame();
      await frame();
    },
    wait: (ms) => new Promise((done) => setTimeout(done, ms)),
    late(ms) {
      const block = () => {
        for (const end = performance.now() + ms; performance.now() < end; );
        requestAnimationFrame(block);
      };
      requestAnimationFrame(block);
    },
    async record(read, ms) {
      const values = [read()];
      const end = performance.now() + ms;
      while (performance.now() < end) {
        values.push(await sample(read));
      }
      return values;
    },
    rest: (read) => roll(read, () => true),
    roll(read) {
      let stopped = false;
      const values = roll(read, () => stopped);
      // `stop` gives the error to the test.
      values.catch(() => {});
      return { stop: () => ((stopped = true), values) };
    },
    hand: {
      take: () => void (hand = { time: undefined, pace: 0, x: 0, y: 0 }),
      pace: (msPerPixel) => void (hand!.pace = msPerPixel),
      wait: (ms) => void (hand!.time! += ms),
      drop: () => void (hand = undefined),
    },
    box(id) {
      const { x, y, width, height } = at(id).getBoundingClientRect();
      return { x: round(x), y: round(y), width: round(width), height: round(height) };
    },
    transitions(id) {
      const element = at(id);
      const own = started.filter(({ target }) => target === element).map(({ property }) => property);
      started.splice(0, started.length, ...started.filter(({ target }) => target !== element));
      return own;
    },
  };
}

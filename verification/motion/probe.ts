// What every page of the motion tests has as `window.probe`. Playwright sends `install` to the page
// as text, so it uses nothing of this file but types.

export interface Probe {
  /** Resolves once the browser has drawn what is in the page now. */
  drawn(): Promise<void>;
  wait(ms: number): Promise<void>;
  /** What `read` gives after each frame of the next `ms`. */
  record<T>(read: () => T, ms: number): Promise<T[]>;
  /**
   * What `read` gives after each frame until it stays the same, with repeats left out. So the first
   * is how it starts and the last is how it ends, however slow the machine is.
   */
  rest<T>(read: () => T): Promise<T[]>;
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

  /** Right after a frame is drawn, so a value is the one on the screen. */
  const frame = () =>
    new Promise<void>((done) =>
      requestAnimationFrame(() => {
        const channel = new MessageChannel();
        channel.port1.onmessage = () => done();
        channel.port2.postMessage(0);
      }),
    );
  const round = (value: number) => Math.round(value * 10) / 10;
  const at = (id: string) => {
    const element = document.getElementById(id);
    if (!element) throw new Error(`The page has no #${id}.`);
    return element;
  };

  globalThis.probe = {
    at,
    async drawn() {
      await frame();
      await frame();
    },
    wait: (ms) => new Promise((done) => setTimeout(done, ms)),
    async record(read, ms) {
      const values = [read()];
      const end = performance.now() + ms;
      while (performance.now() < end) {
        await frame();
        values.push(read());
      }
      return values;
    },
    async rest(read) {
      const values = [read()];
      const limit = performance.now() + 12_000;
      let changed = performance.now();
      let frames = 0;
      while (performance.now() - changed < 250 || frames < 10) {
        if (performance.now() > limit) throw new Error(`It did not come to rest: ${JSON.stringify(values.slice(-5))}`);
        await frame();
        frames++;
        const value = read();
        if (JSON.stringify(value) === JSON.stringify(values.at(-1))) continue;
        values.push(value);
        changed = performance.now();
        frames = 0;
      }
      return values;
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

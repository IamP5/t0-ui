// jsdom has no microphone, no Web Audio, no canvas, no layout and no frame clock, so this file
// stubs all five:
//   navigator.mediaDevices.getUserMedia  -> a promise the test settles, for a stream of two tracks
//   AudioContext and its analyser        -> 128 bins that every read fills from `spectrum`
//   HTMLCanvasElement.getContext('2d')   -> a recorder of the calls the card makes
//   ResizeObserver                       -> reports a 400 by 80 box when the card observes
//   requestAnimationFrame                -> a queue that `frames()` runs, 40 ms apart. ui-sdk's bridge
//                                           waits for frames inside `act`, so `during()` keeps the
//                                           queue running while a step is on its way, as a browser does
// Not covered: real audio and the browser's permission prompt, what the canvas paints (colors,
// the faded edges, the rounded bars), the frame rate, real layout and a real resize, and server
// rendering, where `afterNextRender` never runs.
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { LiveWaveform } from './live-waveform';

const bridge = probeBridge();

const WIDTH = 400;
const HEIGHT = 80;
const COLUMNS = 80;

type Call = readonly [name: string, ...args: number[]];

let calls: Call[];
let pending: Map<number, FrameRequestCallback>;
let cancelled: number[];
let clock: number;
let observers: FakeResizeObserver[];
let contexts: FakeAudioContext[];
let spectrum: (bin: number) => number;
let getUserMedia: ReturnType<
  typeof vi.fn<(constraints: MediaStreamConstraints) => Promise<MediaStream>>
>;
let audioContextFails: boolean;

class FakeResizeObserver {
  observed: Element[] = [];
  disconnected = false;
  constructor(readonly callback: ResizeObserverCallback) {
    observers.push(this);
  }
  observe(element: Element) {
    this.observed.push(element);
    this.report(WIDTH, HEIGHT);
  }
  unobserve() {}
  disconnect() {
    this.disconnected = true;
  }
  report(width: number, height: number) {
    this.callback(
      [{ contentRect: { width, height } } as ResizeObserverEntry],
      this as unknown as ResizeObserver,
    );
  }
}

class FakeAudioContext {
  state: AudioContextState = 'running';
  readonly connected: unknown[] = [];
  readonly sources: unknown[] = [];
  readonly analyser = {
    fftSize: 0,
    smoothingTimeConstant: 0,
    frequencyBinCount: 128,
    reads: 0,
    getByteFrequencyData(data: Uint8Array) {
      this.reads++;
      data.forEach((_, bin) => (data[bin] = spectrum(bin)));
    },
  };
  readonly close = vi.fn(async () => {
    this.state = 'closed';
  });
  constructor() {
    if (audioContextFails) throw new Error('no audio device');
    contexts.push(this);
  }
  createAnalyser() {
    return this.analyser;
  }
  createMediaStreamSource(stream: unknown) {
    this.sources.push(stream);
    return { connect: (node: unknown) => this.connected.push(node) };
  }
}

const fakeStream = () => {
  const tracks = [{ stop: vi.fn() }, { stop: vi.fn() }];
  return { tracks, stream: { getTracks: () => tracks } as unknown as MediaStream };
};

const record =
  (name: string) =>
  (...args: number[]) => {
    calls.push([name, ...args]);
  };
const canvasContext = {
  clearRect: record('clearRect'),
  beginPath: record('beginPath'),
  roundRect: record('roundRect'),
  fill: record('fill'),
  fillRect: record('fillRect'),
  scale: record('scale'),
  createLinearGradient: () => ({ addColorStop() {} }),
};

beforeEach(() => {
  calls = [];
  pending = new Map();
  cancelled = [];
  clock = 0;
  observers = [];
  contexts = [];
  spectrum = () => 0;
  audioContextFails = false;
  getUserMedia = vi.fn();
  let ids = 0;
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    pending.set(++ids, callback);
    return ids;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => {
    if (pending.delete(id)) cancelled.push(id);
  });
  vi.stubGlobal('ResizeObserver', FakeResizeObserver);
  vi.stubGlobal('AudioContext', FakeAudioContext);
  Object.defineProperty(navigator, 'mediaDevices', { configurable: true, value: { getUserMedia } });
  vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
    canvasContext as unknown as CanvasRenderingContext2D,
  );
});

afterEach(() => {
  vi.unstubAllGlobals();
  vi.restoreAllMocks();
  delete (navigator as { mediaDevices?: unknown }).mediaDevices;
});

let card: HTMLElement;

const setup = async () => {
  const { fixture } = await render(LiveWaveform);
  card = fixture.nativeElement;
  const flush = async () => {
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    await fixture.whenStable();
  };
  await flush();
  return { fixture, flush };
};

/** Runs the frames that are waiting, `count` times over, 40 ms apart: longer than the 30 ms between samples. */
const frames = (count = 1) => {
  for (let i = 0; i < count; i++) {
    clock += 40;
    const waiting = [...pending.values()];
    pending.clear();
    for (const callback of waiting) callback(clock);
  }
};

/** Keeps frames coming until `work` settles. How many run is not fixed, so no test counts them. */
const during = async <T>(work: Promise<T>): Promise<T> => {
  let settled = false;
  const result = work.finally(() => (settled = true));
  while (!settled) {
    frames();
    await new Promise((resolve) => setTimeout(resolve));
  }
  return result;
};

/** Every paint since call `from`, each as its `roundRect` calls: x, y, width, height, radius. */
const paints = (from = 0) => {
  const drawn: number[][][] = [];
  for (const [name, ...args] of calls.slice(from)) {
    if (name === 'clearRect') drawn.push([]);
    else if (name === 'roundRect') drawn.at(-1)?.push(args);
  }
  return drawn;
};
const bars = () => paints().at(-1) ?? [];
const heights = () => bars().map(([, , , height]) => height!);

const press = async (label: string, flush: () => Promise<void>) => {
  const result = await during(bridge.agent.act({ steps: [{ ref: label, action: 'press' }] }));
  expect(result.ok, result.error?.message).toBe(true);
  await flush();
};

const buttons = () =>
  screen
    .getAllByRole('button')
    .map((button) => [button.textContent?.trim(), button.getAttribute('data-variant')]);
const waveform = () => screen.getByRole('img');
/** The card's own live region. ui-sdk's shared regions sit on the body, outside the card. */
const status = () => within(card).getByRole('status');
const dottedLine = () => waveform().querySelector('.border-dotted');

/** Presses Start Listening and lets the browser hand over a microphone. */
const listen = async (flush: () => Promise<void>) => {
  const microphone = fakeStream();
  getUserMedia.mockResolvedValueOnce(microphone.stream);
  await press('Start Listening', flush);
  return microphone;
};

describe('LiveWaveform', () => {
  it('opens in the processing state, as the React card does, and asks for no microphone', async () => {
    await setup();
    expect(screen.getByText('Live Audio Waveform')).toBeVisible();
    expect(
      screen.getByText('Real-time microphone input visualization with audio reactivity'),
    ).toBeVisible();
    expect(buttons()).toEqual([
      ['Start Listening', 'outline'],
      ['Stop Processing', 'default'],
      ['Static', 'outline'],
    ]);
    for (const button of screen.getAllByRole('button'))
      expect(button).toHaveAttribute('data-size', 'sm');
    expect(waveform()).toHaveAccessibleName('Processing audio');
    expect(waveform().querySelector('canvas')).toHaveAttribute('aria-hidden', 'true');
    expect(status().textContent).toBe('');
    expect(dottedLine()).toBeNull();
    expect(getUserMedia).not.toHaveBeenCalled();
    expect(contexts).toEqual([]);
  });

  it('sizes the canvas to its box times the pixel ratio, and again when the box changes', async () => {
    vi.stubGlobal('devicePixelRatio', 2);
    await setup();
    const canvas = waveform().querySelector('canvas')!;
    expect(observers).toHaveLength(1);
    expect(observers[0]!.observed).toEqual([waveform()]);
    expect([canvas.width, canvas.height, canvas.style.width, canvas.style.height]).toEqual([
      800,
      160,
      '400px',
      '80px',
    ]);
    expect(calls).toContainEqual(['scale', 2, 2]);

    frames();
    expect(bars()).toHaveLength(COLUMNS);
    observers[0]!.report(200, HEIGHT);
    expect([canvas.width, canvas.style.width]).toEqual([400, '200px']);
    expect(bars()).toHaveLength(40);
  });

  it('draws a moving wave of one bar per five pixels while it processes', async () => {
    await setup();
    frames();
    const first = bars();
    expect(first.map(([x, , width, , radius]) => [x, width, radius])).toEqual(
      Array.from({ length: COLUMNS }, (_, column) => [column * 5, 3, 1.5]),
    );
    for (const [, y, , height] of first) {
      expect(height).toBeGreaterThanOrEqual(4);
      expect(height).toBeLessThanOrEqual(HEIGHT * 0.8);
      expect(y).toBeCloseTo(HEIGHT / 2 - height! / 2);
    }
    frames();
    expect(bars()).not.toEqual(first);
    expect(pending.size).toBe(1);
  });

  it.for([
    ['processing', []],
    ['idle', ['Stop Processing']],
    ['listening', ['Start Listening']],
  ] as const)(
    'is agent-ready while %s: three buttons, each found by its name',
    async ([state, steps]) => {
      const { fixture, flush } = await setup();
      getUserMedia.mockResolvedValue(fakeStream().stream);
      for (const step of steps) await press(step, flush);
      const ready = await during(checkAgentReady(bridge, fixture, `live-waveform ${state}`));
      expect(ready.failures).toEqual([]);
      expect([ready.entries, ready.probes]).toEqual([3, 3]);
      expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label])).toEqual([
        ['button', state === 'listening' ? 'Stop Listening' : 'Start Listening'],
        ['button', state === 'processing' ? 'Stop Processing' : 'Start Processing'],
        ['button', 'Static'],
      ]);
    },
  );

  it('goes idle on Stop Processing: the bars fade out, the dotted line shows and the frames end', async () => {
    const { flush } = await setup();
    frames();
    const from = calls.length;
    await press('Stop Processing', flush);
    expect(buttons()).toEqual([
      ['Start Listening', 'outline'],
      ['Start Processing', 'outline'],
      ['Static', 'outline'],
    ]);
    expect(waveform()).toHaveAccessibleName('Audio waveform idle');
    expect(dottedLine()).not.toBeNull();

    frames(40);
    const fade = paints(from).map((paint) => paint.map(([, , , height]) => height!));
    expect(fade[0]).toHaveLength(COLUMNS);
    expect(fade.at(-1)).toEqual([]);
    const lit = fade.filter((paint) => paint.length > 0);
    expect(lit.length).toBeGreaterThan(10);
    lit
      .slice(1)
      .forEach((paint, at) =>
        paint.forEach((height, column) => expect(height).toBeLessThanOrEqual(lit[at]![column]!)),
      );
    expect(pending.size).toBe(0);
    expect(getUserMedia).not.toHaveBeenCalled();
  });

  it('asks for the microphone once on Start Listening, and says it is waiting until the browser answers', async () => {
    const { flush } = await setup();
    let grant!: (stream: MediaStream) => void;
    getUserMedia.mockReturnValueOnce(new Promise((resolve) => (grant = resolve)));
    await press('Start Listening', flush);
    expect(getUserMedia).toHaveBeenCalledTimes(1);
    expect(getUserMedia).toHaveBeenCalledWith({
      audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
    });
    expect(buttons()).toEqual([
      ['Stop Listening', 'default'],
      ['Start Processing', 'outline'],
      ['Static', 'outline'],
    ]);
    expect(waveform()).toHaveAccessibleName('Waiting for microphone access');
    expect(status()).toHaveTextContent('Waiting for microphone access');
    expect(contexts).toEqual([]);

    const { stream } = fakeStream();
    grant(stream);
    await flush();
    expect(waveform()).toHaveAccessibleName('Live audio waveform');
    expect(status()).toHaveTextContent('Live audio waveform');
    expect(dottedLine()).toBeNull();
    expect(contexts).toHaveLength(1);
    const [context] = contexts;
    expect([context!.analyser.fftSize, context!.analyser.smoothingTimeConstant]).toEqual([
      256, 0.8,
    ]);
    expect(context!.sources).toEqual([stream]);
    expect(context!.connected).toEqual([context!.analyser]);
    expect(getUserMedia).toHaveBeenCalledTimes(1);
  });

  it('draws what the analyser hears: full bars for a loud input, the smallest for silence, the low notes in the middle', async () => {
    const { flush } = await setup();
    await listen(flush);

    spectrum = () => 255;
    frames();
    expect(bars()).toEqual(
      Array.from({ length: COLUMNS }, (_, column) => [column * 5, 8, 3, 64, 1.5]),
    );

    spectrum = () => 0;
    frames();
    expect(bars()).toEqual(
      Array.from({ length: COLUMNS }, (_, column) => [column * 5, 38, 3, 4, 1.5]),
    );

    // Bins 6 to 50 are the band the card reads. Only its lowest third is loud here.
    spectrum = (bin) => (bin < 21 ? 255 : 0);
    frames();
    const drawn = heights();
    expect(drawn.slice(0, 26)).toEqual(Array(26).fill(4));
    expect(drawn.slice(27, 53)).toEqual(Array(26).fill(64));
    expect(drawn.slice(54)).toEqual(Array(26).fill(4));

    const reads = contexts[0]!.analyser.reads;
    frames(3);
    expect(contexts[0]!.analyser.reads).toBe(reads + 3);
  });

  it('shows the microphone as unavailable when permission is denied, and holds no stream or audio context', async () => {
    const { flush } = await setup();
    frames();
    getUserMedia.mockRejectedValueOnce(new DOMException('Permission denied', 'NotAllowedError'));
    await press('Start Listening', flush);
    expect(buttons()[0]).toEqual(['Stop Listening', 'default']);
    expect(waveform()).toHaveAccessibleName('Microphone unavailable');
    expect(status()).toHaveTextContent('Microphone unavailable');
    expect(dottedLine()).not.toBeNull();
    expect(contexts).toEqual([]);
    frames(40);
    expect(bars()).toEqual([]);
    expect(pending.size).toBe(0);

    await press('Stop Listening', flush);
    expect(buttons()[0]).toEqual(['Start Listening', 'outline']);
    expect(waveform()).toHaveAccessibleName('Audio waveform idle');
    expect(status().textContent).toBe('');
  });

  it('ends the tracks it was given when the audio context cannot start', async () => {
    const { flush } = await setup();
    audioContextFails = true;
    const { tracks } = await listen(flush);
    expect(waveform()).toHaveAccessibleName('Microphone unavailable');
    for (const track of tracks) expect(track.stop).toHaveBeenCalledTimes(1);
  });

  it('ends every track, closes the audio context and cancels the frame on Stop Listening', async () => {
    const user = userEvent.setup();
    const { flush } = await setup();
    const { tracks } = await listen(flush);
    spectrum = () => 255;
    frames();
    const [listeningFrame] = [...pending.keys()];
    expect(pending.size).toBe(1);
    const reads = contexts[0]!.analyser.reads;

    // By the keyboard, which needs no frame: the frame that waits now is the one the stop must cancel.
    screen.getByRole('button', { name: 'Stop Listening' }).focus();
    await user.keyboard('{Enter}');
    await flush();
    for (const track of tracks) expect(track.stop).toHaveBeenCalledTimes(1);
    expect(contexts[0]!.close).toHaveBeenCalledTimes(1);
    expect(cancelled).toContain(listeningFrame);
    expect(buttons()[0]).toEqual(['Start Listening', 'outline']);
    expect(waveform()).toHaveAccessibleName('Audio waveform idle');

    frames(40);
    expect(contexts[0]!.analyser.reads).toBe(reads);
    expect(bars()).toEqual([]);
    expect(pending.size).toBe(0);
  });

  it('releases the microphone, the frame and the resize observer when it is destroyed while listening', async () => {
    const { fixture, flush } = await setup();
    const { tracks } = await listen(flush);
    frames();
    expect(pending.size).toBe(1);

    fixture.destroy();
    for (const track of tracks) expect(track.stop).toHaveBeenCalledTimes(1);
    expect(contexts[0]!.close).toHaveBeenCalledTimes(1);
    expect(pending.size).toBe(0);
    expect(observers[0]!.disconnected).toBe(true);
    const drawn = calls.length;
    frames(3);
    expect(calls).toHaveLength(drawn);
  });

  it.for(['Stop Listening', 'destroy'] as const)(
    'ends a stream that arrives after %s, and opens no audio context for it',
    async (exit) => {
      const { fixture, flush } = await setup();
      let grant!: (stream: MediaStream) => void;
      getUserMedia.mockReturnValueOnce(new Promise((resolve) => (grant = resolve)));
      await press('Start Listening', flush);
      if (exit === 'destroy') fixture.destroy();
      else await press('Stop Listening', flush);

      const { tracks, stream } = fakeStream();
      grant(stream);
      await new Promise((resolve) => setTimeout(resolve));
      for (const track of tracks) expect(track.stop).toHaveBeenCalledTimes(1);
      expect(contexts).toEqual([]);
    },
  );

  it('listens again after a stop, with a new stream and a new audio context', async () => {
    const { flush } = await setup();
    const first = await listen(flush);
    await press('Stop Listening', flush);
    const reads = contexts[0]!.analyser.reads;
    const second = await listen(flush);
    expect(getUserMedia).toHaveBeenCalledTimes(2);
    expect(contexts).toHaveLength(2);
    expect(contexts.map((context) => context.state)).toEqual(['closed', 'running']);
    for (const track of first.tracks) expect(track.stop).toHaveBeenCalledTimes(1);
    for (const track of second.tracks) expect(track.stop).not.toHaveBeenCalled();
    expect(waveform()).toHaveAccessibleName('Live audio waveform');

    spectrum = () => 255;
    frames();
    expect(heights()).toEqual(Array(COLUMNS).fill(64));
    expect(contexts[0]!.analyser.reads).toBe(reads);
  });

  it('lets go of the microphone when processing starts, since the card shows one or the other', async () => {
    const { flush } = await setup();
    const { tracks } = await listen(flush);
    await press('Start Processing', flush);
    expect(buttons()).toEqual([
      ['Start Listening', 'outline'],
      ['Stop Processing', 'default'],
      ['Static', 'outline'],
    ]);
    expect(waveform()).toHaveAccessibleName('Processing audio');
    for (const track of tracks) expect(track.stop).toHaveBeenCalledTimes(1);
    expect(contexts[0]!.close).toHaveBeenCalledTimes(1);
  });

  it('switches to scrolling, where each sample adds one bar at the right edge', async () => {
    const { flush } = await setup();
    await press('Static', flush);
    expect(buttons()[2]).toEqual(['Scrolling', 'outline']);
    await listen(flush);

    frames();
    const quiet = bars();
    expect(quiet[0]).toEqual([WIDTH - 5, 38, 3, 4, 1.5]);
    spectrum = () => 255;
    frames();
    expect(bars()).toHaveLength(quiet.length + 1);
    expect(bars().slice(0, 2)).toEqual([
      [WIDTH - 5, 8, 3, 64, 1.5],
      [WIDTH - 10, 38, 3, 4, 1.5],
    ]);
    spectrum = () => 0;
    frames();
    expect(bars().slice(0, 3)).toEqual([
      [WIDTH - 5, 38, 3, 4, 1.5],
      [WIDTH - 10, 8, 3, 64, 1.5],
      [WIDTH - 15, 38, 3, 4, 1.5],
    ]);

    await press('Scrolling', flush);
    expect(buttons()[2]).toEqual(['Static', 'outline']);
    frames();
    expect(bars()).toHaveLength(COLUMNS);
  });

  it('takes Enter and Space on its buttons', async () => {
    const user = userEvent.setup();
    const { flush } = await setup();
    screen.getByRole('button', { name: 'Stop Processing' }).focus();
    await user.keyboard('{Enter}');
    await flush();
    expect(screen.getByRole('button', { name: 'Start Processing' })).toHaveFocus();
    await user.keyboard(' ');
    await flush();
    expect(screen.getByRole('button', { name: 'Stop Processing' })).toHaveFocus();
    await user.tab();
    await user.keyboard('{Enter}');
    await flush();
    expect(buttons()[2]).toEqual(['Scrolling', 'outline']);
  });
});

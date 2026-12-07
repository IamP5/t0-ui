// jsdom has no frame clock and no Web Audio, so this file stubs both:
//   requestAnimationFrame -> a queue that `frames()` runs at times the test picks. ui-sdk's bridge waits
//                            for frames inside `act`, so `during()` keeps the queue running, with the
//                            clock held still, while a step is on its way
//   AudioContext          -> a constructor that only counts. The card, like shadcn's, draws a made-up
//                            wave and passes no stream to its visualizer, so the count must stay at 0
// Not covered: the colors and the 150 ms height transition (jsdom loads no stylesheet), the frame rate
// and a hidden tab pausing the frames, layout, and server rendering, where `afterNextRender` never runs.
// The wave adds `Math.random()` noise, which is not stubbed: the tests assert the band each bar must be in.
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { vi } from 'vitest';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { BarVisualizer } from './bar-visualizer';

const bridge = probeBridge();

const BARS = 20;

let pending: Map<number, FrameRequestCallback>;
let requested: number;
let clock: number;
let audioContexts: number;

beforeEach(() => {
  pending = new Map();
  requested = 0;
  clock = 0;
  audioContexts = 0;
  vi.stubGlobal('requestAnimationFrame', (callback: FrameRequestCallback) => {
    pending.set(++requested, callback);
    return requested;
  });
  vi.stubGlobal('cancelAnimationFrame', (id: number) => void pending.delete(id));
  vi.stubGlobal(
    'AudioContext',
    class {
      constructor() {
        audioContexts++;
      }
    },
  );
});

afterEach(() => vi.unstubAllGlobals());

/** Runs the waiting frames `count` times over, `apart` milliseconds from one to the next. */
const runFrames = (count: number, apart: number) => {
  for (let i = 0; i < count; i++) {
    clock += apart;
    const waiting = [...pending.values()];
    pending.clear();
    for (const callback of waiting) callback(clock);
  }
};

const setup = async () => {
  const { fixture } = await render(BarVisualizer);
  const flush = async () => {
    await fixture.whenStable();
    await new Promise((resolve) => setTimeout(resolve));
    fixture.detectChanges();
  };
  const frames = async (count = 1, apart = 50) => {
    runFrames(count, apart);
    await flush();
  };
  /** Keeps frames coming, at one instant, until `work` settles. */
  const during = async <T>(work: Promise<T>): Promise<T> => {
    let settled = false;
    const result = work.finally(() => (settled = true));
    while (!settled) await frames(1, 0);
    return result;
  };
  /** Presses a button as an agent does. The new animation starts on the frame after the press. */
  const press = async (label: string) => {
    const result = await during(bridge.agent.act({ steps: [{ ref: label, action: 'press' }] }));
    expect(result.ok, result.error?.message).toBe(true);
    await frames(1, 0);
  };
  await flush();
  return { fixture, frames, during, press };
};

const visualizer = () => screen.getByRole('img');
const bars = () => Array.from(visualizer().children) as HTMLElement[];
const heights = () => bars().map((bar) => parseFloat(bar.style.height));
const lit = () => bars().flatMap((bar, index) => (bar.getAttribute('data-highlighted') === 'true' ? [index] : []));
const buttons = () =>
  screen.getAllByRole('button').map((button) => [button.textContent?.trim(), button.getAttribute('data-variant')]);

/** The heights the wave allows `seconds` into a state: its sine, plus up to 0.2 of noise, kept within 15% and 90%. */
const expectWave = (seconds: number) => {
  const percent = (level: number) => Math.min(90, Math.max(15, Math.max(0.1, Math.min(1, level)) * 100 + 5));
  heights().forEach((height, bar) => {
    const base = Math.sin(seconds * 2 + bar * 0.5) * 0.3 + 0.5;
    expect(height, `bar ${bar}`).toBeGreaterThanOrEqual(percent(base) - 1e-6);
    expect(height, `bar ${bar}`).toBeLessThanOrEqual(percent(base + 0.2) + 1e-6);
  });
};

describe('BarVisualizer', () => {
  it('opens in the speaking state with twenty lit bars at rest, and opens no audio context', async () => {
    await setup();
    expect(screen.getByText('Audio Frequency Visualizer')).toBeVisible();
    expect(
      screen.getByText('Real-time frequency band visualization with animated state transitions'),
    ).toBeVisible();
    expect(buttons()).toEqual([
      ['Connecting', 'outline'],
      ['Listening', 'outline'],
      ['Speaking', 'default'],
    ]);
    for (const button of screen.getAllByRole('button')) expect(button).toHaveAttribute('data-size', 'sm');
    expect(visualizer()).toHaveAccessibleName('Audio frequency bars, speaking');
    expect(visualizer()).toHaveAttribute('data-state', 'speaking');
    expect(heights()).toEqual(Array(BARS).fill(25));
    expect(lit()).toHaveLength(BARS);
    expect(audioContexts).toBe(0);
  });

  it('moves every bar along a wave while speaking, no more often than every 50 ms', async () => {
    const { frames } = await setup();
    await frames();
    expectWave(0);
    const first = heights();
    expect(new Set(first).size).toBeGreaterThan(10);

    await frames(1, 16);
    expect(heights()).toEqual(first);

    await frames(1, 484);
    expectWave(0.5);
    expect(heights()).not.toEqual(first);
    expect(lit()).toHaveLength(BARS);
    await frames(1, 1000);
    expect(lit()).toHaveLength(BARS);
  });

  it.for(['speaking', 'connecting', 'listening'] as const)(
    'is agent-ready while %s: three buttons, each found by its name',
    async (state) => {
      const { fixture, during, press } = await setup();
      if (state !== 'speaking') await press(state === 'connecting' ? 'Connecting' : 'Listening');
      const ready = await during(checkAgentReady(bridge, fixture, `bar-visualizer ${state}`));
      expect(ready.failures).toEqual([]);
      expect([ready.entries, ready.probes]).toEqual([3, 3]);
      expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label])).toEqual([
        ['button', 'Connecting'],
        ['button', 'Listening'],
        ['button', 'Speaking'],
      ]);
    },
  );

  it('rests the bars on Connecting and runs a lit pair from the edges to the middle and out again, every 100 ms', async () => {
    const { frames, press } = await setup();
    await frames(3);
    await press('Connecting');
    expect(buttons()).toEqual([
      ['Connecting', 'default'],
      ['Listening', 'outline'],
      ['Speaking', 'outline'],
    ]);
    expect(visualizer()).toHaveAccessibleName('Audio frequency bars, connecting');
    expect(visualizer()).toHaveAttribute('data-state', 'connecting');
    expect(heights()).toEqual(Array(BARS).fill(25));
    expect(lit()).toEqual([0, 19]);

    await frames(1, 99);
    expect(lit()).toEqual([0, 19]);
    await frames(1, 1);
    expect(lit()).toEqual([1, 18]);
    await frames(8, 100);
    expect(lit()).toEqual([9, 10]);
    await frames(1, 100);
    expect(lit()).toEqual([9, 10]);
    await frames(9, 100);
    expect(lit()).toEqual([0, 19]);
    await frames(1, 100);
    expect(lit()).toEqual([0, 19]);
    await frames(1, 100);
    expect(lit()).toEqual([1, 18]);
    expect(heights()).toEqual(Array(BARS).fill(25));
  });

  it('blinks the middle bar on Listening, half a second on and half a second off, over a moving wave', async () => {
    const { frames, press } = await setup();
    await press('Listening');
    expect(buttons()).toEqual([
      ['Connecting', 'outline'],
      ['Listening', 'default'],
      ['Speaking', 'outline'],
    ]);
    expect(visualizer()).toHaveAccessibleName('Audio frequency bars, listening');
    expect(lit()).toEqual([10]);
    expectWave(0);
    const first = heights();

    await frames(1, 500);
    expect(lit()).toEqual([]);
    expectWave(0.5);
    expect(heights()).not.toEqual(first);
    await frames(1, 500);
    expect(lit()).toEqual([10]);
  });

  it('starts the wave again from rest when Speaking follows Connecting', async () => {
    const { frames, press } = await setup();
    await press('Connecting');
    await frames(4, 100);
    expect(lit()).toEqual([4, 15]);
    await press('Speaking');
    expect(buttons()[2]).toEqual(['Speaking', 'default']);
    expect(lit()).toHaveLength(BARS);
    expectWave(0);
  });

  it('takes Enter and Space on its buttons', async () => {
    const user = userEvent.setup();
    const { frames } = await setup();
    screen.getByRole('button', { name: 'Connecting' }).focus();
    await user.keyboard('{Enter}');
    await frames(1, 0);
    expect(buttons()[0]).toEqual(['Connecting', 'default']);
    expect(lit()).toEqual([0, 19]);
    await user.tab();
    await user.keyboard(' ');
    await frames(1, 0);
    expect(buttons()).toEqual([
      ['Connecting', 'outline'],
      ['Listening', 'default'],
      ['Speaking', 'outline'],
    ]);
    expect(lit()).toEqual([10]);
  });

  it.for(['speaking', 'connecting'] as const)(
    'stops for good when it is destroyed while %s: no frame waits, none is asked for, and no audio context was opened',
    async (state) => {
      const { fixture, frames, press } = await setup();
      if (state === 'connecting') await press('Connecting');
      await frames(3);
      expect(pending.size).toBe(1);

      fixture.destroy();
      expect(pending.size).toBe(0);
      const asked = requested;
      runFrames(5, 100);
      expect(requested).toBe(asked);
      expect(audioContexts).toBe(0);
    },
  );
});

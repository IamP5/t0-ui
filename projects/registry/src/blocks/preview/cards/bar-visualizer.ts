import { Component, DestroyRef, NgZone, afterNextRender, inject, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card/card';

type AgentState = 'connecting' | 'listening' | 'speaking';

interface Animation {
  readonly label: string;
  /** The bars lit at each step, and how long a step lasts in milliseconds. */
  readonly steps: readonly (readonly number[])[];
  readonly interval: number;
  /** Whether the bar heights follow the made-up volume wave. */
  readonly wave: boolean;
}

interface Clock {
  readonly start: number;
  stepped: number;
  sampled: number;
  step: number;
}

const BAR_COUNT = 20;
const MIN_HEIGHT = 15;
const MAX_HEIGHT = 90;
const SAMPLE_EVERY_MS = 50;
const IDLE_LEVELS: readonly number[] = Array.from({ length: BAR_COUNT }, () => 0.2);
const EVERY_BAR: readonly number[] = Array.from({ length: BAR_COUNT }, (_, bar) => bar);

const ANIMATIONS: Readonly<Record<AgentState, Animation>> = {
  connecting: {
    label: 'Connecting',
    steps: EVERY_BAR.map((bar) => [bar, BAR_COUNT - 1 - bar]),
    interval: 2000 / BAR_COUNT,
    wave: false,
  },
  listening: { label: 'Listening', steps: [[Math.floor(BAR_COUNT / 2)], []], interval: 500, wave: true },
  speaking: { label: 'Speaking', steps: [EVERY_BAR], interval: 1000, wave: true },
};
const STATES = Object.keys(ANIMATIONS) as AgentState[];

const waveLevel = (seconds: number, bar: number) =>
  Math.max(0.1, Math.min(1, Math.sin(seconds * 2 + bar * 0.5) * 0.3 + 0.5 + Math.random() * 0.2));

@Component({
  selector: 't0-bar-visualizer',
  imports: [Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Audio Frequency Visualizer</div>
        <div t0CardDescription>Real-time frequency band visualization with animated state transitions</div>
      </div>
      <div t0CardContent>
        <div
          role="img"
          [attr.aria-label]="'Audio frequency bars, ' + state()"
          [attr.data-state]="state()"
          class="relative flex h-40 w-full max-w-full items-end justify-center gap-1.5 overflow-hidden rounded-lg bg-muted p-4"
        >
          @for (level of levels(); track $index) {
            <div
              [attr.data-highlighted]="highlighted().includes($index)"
              class="max-w-[12px] min-w-[8px] flex-1 rounded-full bg-border transition-all duration-150 data-[highlighted=true]:bg-chart-3"
              [style.height.%]="height(level)"
            ></div>
          }
        </div>
      </div>
      <div t0CardFooter class="gap-2">
        @for (option of states; track option) {
          <button t0Button size="sm" [variant]="state() === option ? 'default' : 'outline'" (action)="enter(option)">
            {{ animations[option].label }}
          </button>
        }
      </div>
    </div>
  `,
})
export class BarVisualizer {
  protected readonly states = STATES;
  protected readonly animations = ANIMATIONS;
  protected readonly state = signal<AgentState>('speaking');
  protected readonly levels = signal(IDLE_LEVELS);
  protected readonly highlighted = signal(ANIMATIONS.speaking.steps[0]!);

  // Reset on every change of state, so the next frame starts the new animation from its first step.
  #clock: Clock | null = null;
  #frame = 0;

  constructor() {
    const zone = inject(NgZone);
    afterNextRender(() => zone.runOutsideAngular(() => (this.#frame = requestAnimationFrame(this.#tick))));
    inject(DestroyRef).onDestroy(() => cancelAnimationFrame(this.#frame));
  }

  protected height(level: number): number {
    return Math.min(MAX_HEIGHT, Math.max(MIN_HEIGHT, level * 100 + 5));
  }

  protected enter(state: AgentState): void {
    if (state === this.state()) return;
    this.state.set(state);
    this.highlighted.set(ANIMATIONS[state].steps[0]!);
    if (!ANIMATIONS[state].wave) this.levels.set(IDLE_LEVELS);
    this.#clock = null;
  }

  readonly #tick = (now: number): void => {
    this.#frame = requestAnimationFrame(this.#tick);
    const { steps, interval, wave } = ANIMATIONS[this.state()];
    const clock = (this.#clock ??= { start: now, stepped: now, sampled: -Infinity, step: 0 });
    if (now - clock.stepped >= interval) {
      clock.step = (clock.step + 1) % steps.length;
      clock.stepped = now;
      this.highlighted.set(steps[clock.step]!);
    }
    if (wave && now - clock.sampled >= SAMPLE_EVERY_MS) {
      clock.sampled = now;
      const seconds = (now - clock.start) / 1000;
      const next = EVERY_BAR.map((bar) => waveLevel(seconds, bar));
      // A change too small to see renders nothing.
      const shown = this.levels();
      if (next.some((level, bar) => Math.abs(level - shown[bar]!) > 0.05)) this.levels.set(next);
    }
  };
}

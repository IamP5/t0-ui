import {
  Component,
  DestroyRef,
  NgZone,
  afterNextRender,
  computed,
  inject,
  signal,
  viewChild,
  type ElementRef,
} from '@angular/core';
import { Button } from '@/components/ui/button/button';
import {
  Card,
  CardContent,
  CardDescription,
  CardFooter,
  CardHeader,
  CardTitle,
} from '@/components/ui/card/card';

type Mode = 'static' | 'scrolling';

// `asking`, `live` and `unavailable` are the three faces of React's `active`: the button reads
// "Stop Listening" in each. Only `live` holds a microphone.
type Status = 'idle' | 'processing' | 'asking' | 'live' | 'unavailable';

interface Microphone {
  readonly stream: MediaStream;
  readonly context: AudioContext;
  readonly analyser: AnalyserNode;
}

interface Size {
  readonly width: number;
  readonly height: number;
}

const BAR_WIDTH = 3;
const BAR_GAP = 2;
const BAR_STEP = BAR_WIDTH + BAR_GAP;
const BAR_RADIUS = 1.5;
const BAR_MIN_HEIGHT = 4;
const BAR_COLOR = 'gray';
const FADE_WIDTH = 24;
const FFT_SIZE = 256;
const SMOOTHING = 0.8;
const HISTORY_SIZE = 120;
const SAMPLE_EVERY_MS = 30;
const FALLBACK_WIDTH = 200;

const DESCRIPTIONS: Readonly<Record<Status, string>> = {
  idle: 'Audio waveform idle',
  processing: 'Processing audio',
  asking: 'Waiting for microphone access',
  live: 'Live audio waveform',
  unavailable: 'Microphone unavailable',
};

const clampBar = (value: number) => Math.max(0.05, Math.min(1, value));

const voiceBand = (data: Uint8Array) =>
  data.slice(Math.floor(data.length * 0.05), Math.floor(data.length * 0.4));

function spectrumBars(data: Uint8Array, count: number): number[] {
  const band = voiceBand(data);
  const half = Math.floor(count / 2);
  const side = Array.from({ length: half }, (_, i) =>
    Math.max(0.05, Math.min(1, band[Math.floor((i / half) * band.length)]! / 255)),
  );
  return [...[...side].reverse(), ...side];
}

function loudness(data: Uint8Array): number {
  const band = voiceBand(data);
  const sum = band.reduce((total, value) => total + value, 0);
  return Math.min(1, Math.max(0.05, sum / band.length / 255));
}

function processingBars(
  mode: Mode,
  count: number,
  time: number,
  heard: readonly number[],
  blend: number,
): number[] {
  const half = mode === 'static' ? Math.floor(count / 2) : count / 2;
  return Array.from({ length: count }, (_, i) => {
    const position = (i - half) / half;
    const [a, b, c] =
      mode === 'static' ? [position * 3, position * 2, position] : [i * 0.15, i * 0.1, i * 0.05];
    const wave =
      Math.sin(time * 1.5 + a) * 0.25 +
      Math.sin(time * 0.8 - b) * 0.2 +
      Math.cos(time * 2 + c) * 0.15;
    const value = (0.2 + wave) * (1 - Math.abs(position) * 0.4);
    if (heard.length === 0 || blend >= 1) return clampBar(value);
    const from =
      mode === 'static' ? Math.min(i, heard.length - 1) : Math.floor((i / count) * heard.length);
    return clampBar((heard[from] || 0) * (1 - blend) + value * blend);
  });
}

function edgeFade(ctx: CanvasRenderingContext2D, width: number): CanvasGradient {
  const gradient = ctx.createLinearGradient(0, 0, width, 0);
  const stop = Math.min(0.3, FADE_WIDTH / width);
  gradient.addColorStop(0, 'rgba(255,255,255,1)');
  gradient.addColorStop(stop, 'rgba(255,255,255,0)');
  gradient.addColorStop(1 - stop, 'rgba(255,255,255,0)');
  gradient.addColorStop(1, 'rgba(255,255,255,1)');
  return gradient;
}

function paint(
  ctx: CanvasRenderingContext2D,
  { width, height }: Size,
  mode: Mode,
  bars: readonly number[],
  fade: CanvasGradient | null,
): void {
  ctx.clearRect(0, 0, width, height);
  const columns = Math.min(Math.floor(width / BAR_STEP), bars.length);
  for (let i = 0; i < columns; i++) {
    const value = (mode === 'static' ? bars[i] : bars[bars.length - 1 - i]) || 0.1;
    const x = mode === 'static' ? i * BAR_STEP : width - (i + 1) * BAR_STEP;
    const barHeight = Math.max(BAR_MIN_HEIGHT, value * height * 0.8);
    ctx.fillStyle = BAR_COLOR;
    ctx.globalAlpha = 0.4 + value * 0.6;
    ctx.beginPath();
    ctx.roundRect(x, height / 2 - barHeight / 2, BAR_WIDTH, barHeight, BAR_RADIUS);
    ctx.fill();
  }
  if (fade) {
    ctx.globalCompositeOperation = 'destination-out';
    ctx.fillStyle = fade;
    ctx.fillRect(0, 0, width, height);
    ctx.globalCompositeOperation = 'source-over';
  }
  ctx.globalAlpha = 1;
}

@Component({
  selector: 't0-live-waveform',
  imports: [Button, Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Live Audio Waveform</div>
        <div t0CardDescription>Real-time microphone input visualization with audio reactivity</div>
      </div>
      <div t0CardContent>
        <div
          #container
          class="relative h-full w-full"
          style="height: 80px"
          role="img"
          [attr.aria-label]="description()"
        >
          @if (flat()) {
            <div
              class="absolute top-1/2 right-0 left-0 -translate-y-1/2 border-t-2 border-dotted border-muted-foreground/20"
            ></div>
          }
          <canvas #canvas class="block h-full w-full" aria-hidden="true"></canvas>
        </div>
        <span class="sr-only" role="status">{{ notice() }}</span>
      </div>
      <div t0CardFooter class="gap-2">
        <button
          t0Button
          size="sm"
          [variant]="active() ? 'default' : 'outline'"
          (action)="toggleListening()"
        >
          {{ active() ? 'Stop' : 'Start' }} Listening
        </button>
        <button
          t0Button
          size="sm"
          [variant]="status() === 'processing' ? 'default' : 'outline'"
          (action)="toggleProcessing()"
        >
          {{ status() === 'processing' ? 'Stop' : 'Start' }} Processing
        </button>
        <button t0Button size="sm" variant="outline" (action)="toggleMode()">
          {{ mode() === 'static' ? 'Static' : 'Scrolling' }}
        </button>
      </div>
    </div>
  `,
})
export class LiveWaveform {
  protected readonly status = signal<Status>('processing');
  protected readonly mode = signal<Mode>('static');
  protected readonly active = computed(() =>
    ['asking', 'live', 'unavailable'].includes(this.status()),
  );
  protected readonly flat = computed(
    () => this.status() === 'idle' || this.status() === 'unavailable',
  );
  protected readonly description = computed(() => DESCRIPTIONS[this.status()]);
  protected readonly notice = computed(() => (this.active() ? this.description() : ''));

  private readonly container = viewChild.required<ElementRef<HTMLElement>>('container');
  private readonly canvas = viewChild.required<ElementRef<HTMLCanvasElement>>('canvas');
  readonly #zone = inject(NgZone);

  // What the frame loop reads and writes. None of it is a signal: a frame renders no template.
  #ctx: CanvasRenderingContext2D | null = null;
  #size: Size = { width: 0, height: 0 };
  #edge: CanvasGradient | null = null;
  #bars: number[] = [];
  #heard: number[] = [];
  #time = 0;
  #blend = 0;
  #faded = 0;
  #sampledAt = 0;

  #frame = 0;
  #microphone: Microphone | null = null;
  #request = 0;

  constructor() {
    let resize: ResizeObserver | undefined;
    afterNextRender(() => {
      this.#ctx = this.canvas().nativeElement.getContext('2d');
      resize = new ResizeObserver(([entry]) => entry && this.#fit(entry.contentRect));
      this.#zone.runOutsideAngular(() => resize!.observe(this.container().nativeElement));
      this.#run();
    });
    inject(DestroyRef).onDestroy(() => {
      resize?.disconnect();
      this.#release();
      this.#halt();
      this.#ctx = null;
    });
  }

  protected toggleListening(): void {
    if (this.active()) {
      this.#enter('idle');
      return;
    }
    this.#enter('asking');
    void this.#listen();
  }

  protected toggleProcessing(): void {
    this.#enter(this.status() === 'processing' ? 'idle' : 'processing');
  }

  protected toggleMode(): void {
    this.mode.update((mode) => (mode === 'static' ? 'scrolling' : 'static'));
    this.#bars = [];
    this.#time = 0;
    this.#blend = 0;
    this.#run();
  }

  // Every way out of listening passes here, so the microphone never outlives it.
  #enter(status: Status): void {
    if (status !== 'live') this.#release();
    this.#time = 0;
    this.#blend = 0;
    this.#faded = 0;
    this.status.set(status);
    this.#run();
  }

  async #listen(): Promise<void> {
    const request = ++this.#request;
    let stream: MediaStream | undefined;
    let context: AudioContext | undefined;
    try {
      stream = await navigator.mediaDevices.getUserMedia({
        audio: { echoCancellation: true, noiseSuppression: true, autoGainControl: true },
      });
      // Stop was pressed, or the card left the page, while the browser asked.
      if (request !== this.#request) throw new Error('superseded');
      context = new AudioContext();
      const analyser = context.createAnalyser();
      analyser.fftSize = FFT_SIZE;
      analyser.smoothingTimeConstant = SMOOTHING;
      context.createMediaStreamSource(stream).connect(analyser);
      this.#microphone = { stream, context, analyser };
      if (this.mode() === 'scrolling') this.#bars = [];
      this.#enter('live');
    } catch {
      stream?.getTracks().forEach((track) => track.stop());
      if (context && context.state !== 'closed') void context.close().catch(() => undefined);
      if (request === this.#request) this.#enter('unavailable');
    }
  }

  #release(): void {
    this.#request++;
    const microphone = this.#microphone;
    if (!microphone) return;
    this.#microphone = null;
    microphone.stream.getTracks().forEach((track) => track.stop());
    if (microphone.context.state !== 'closed')
      void microphone.context.close().catch(() => undefined);
  }

  #fit({ width, height }: Size): void {
    const canvas = this.canvas().nativeElement;
    const ratio = window.devicePixelRatio || 1;
    canvas.width = width * ratio;
    canvas.height = height * ratio;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    this.#ctx?.scale(ratio, ratio);
    this.#size = { width, height };
    this.#edge = null;
    this.#paint();
  }

  #run(): void {
    this.#halt();
    if (this.#ctx)
      this.#zone.runOutsideAngular(() => (this.#frame = requestAnimationFrame(this.#tick)));
  }

  #halt(): void {
    if (this.#frame) cancelAnimationFrame(this.#frame);
    this.#frame = 0;
  }

  readonly #tick = (now: number): void => {
    this.#frame = 0;
    const moving = this.#advance(now);
    this.#paint();
    if (moving) this.#frame = requestAnimationFrame(this.#tick);
  };

  // Returns whether another frame has something new to show. A still card requests none.
  #advance(now: number): boolean {
    const columns = Math.floor(this.#size.width / BAR_STEP);
    switch (this.status()) {
      case 'processing':
        this.#time += 0.03;
        this.#blend = Math.min(1, this.#blend + 0.02);
        this.#bars = processingBars(
          this.mode(),
          Math.floor((this.#size.width || FALLBACK_WIDTH) / BAR_STEP),
          this.#time,
          this.#heard,
          this.#blend,
        );
        return true;
      case 'live': {
        const analyser = this.#microphone?.analyser;
        if (!analyser || now - this.#sampledAt <= SAMPLE_EVERY_MS) return true;
        this.#sampledAt = now;
        const data = new Uint8Array(analyser.frequencyBinCount);
        analyser.getByteFrequencyData(data);
        if (this.mode() === 'static') {
          this.#bars = spectrumBars(data, columns);
          this.#heard = this.#bars;
        } else {
          this.#bars.push(loudness(data));
          this.#heard = [...this.#bars];
          if (this.#bars.length > HISTORY_SIZE) this.#bars.shift();
        }
        return true;
      }
      case 'asking':
        return false;
      case 'idle':
      case 'unavailable':
        this.#faded += 0.03;
        this.#bars = this.#faded < 1 ? this.#bars.map((value) => value * (1 - this.#faded)) : [];
        return this.#bars.length > 0;
    }
  }

  #paint(): void {
    const ctx = this.#ctx;
    const { width } = this.#size;
    if (!ctx || width <= 0) return;
    this.#edge ??= edgeFade(ctx, width);
    paint(ctx, this.#size, this.mode(), this.#bars, this.#edge);
  }
}

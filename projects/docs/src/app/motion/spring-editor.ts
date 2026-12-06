import { Component, ElementRef, computed, signal, viewChild } from '@angular/core';
import { defaultMotionTokens, springParams, springPosition, springToCss } from '@t0/theme';
import { Button } from '@/components/ui/button/button';
import { DocsCodeBlock } from '../ui/code-block';
import { DocsSlider } from '../ui/slider';

const WIDTH = 320;
const HEIGHT = 160;
/** Room above the target line for overshoot. */
const TOP = 0.3;

@Component({
  selector: 'docs-spring-editor',
  imports: [Button, DocsCodeBlock, DocsSlider],
  host: { class: 'block' },
  template: `
    <div
      class="grid gap-6 rounded-xl border bg-card p-4 text-card-foreground sm:p-6 lg:grid-cols-[16rem_minmax(0,1fr)]"
    >
      <div class="grid content-start gap-5">
        <docs-slider
          label="Duration"
          [value]="duration()"
          (valueChange)="duration.set($event)"
          [min]="0.1"
          [max]="1.5"
          [step]="0.01"
          [format]="{ style: 'unit', unit: 'second', maximumFractionDigits: 2 }"
          description="How long the spring feels, in seconds."
        />
        <docs-slider
          label="Bounce"
          [value]="bounce()"
          (valueChange)="bounce.set($event)"
          [min]="-0.5"
          [max]="0.9"
          [step]="0.01"
          description="0 settles without overshoot. Above 0 overshoots, below 0 is slower to arrive."
        />
        <dl class="grid grid-cols-2 gap-2 text-sm">
          <dt class="text-muted-foreground">Settles in</dt>
          <dd class="text-end font-mono tabular-nums">{{ css().durationMs }} ms</dd>
          <dt class="text-muted-foreground">Stops in linear()</dt>
          <dd class="text-end font-mono tabular-nums">{{ css().points }}</dd>
        </dl>
        <div class="flex flex-wrap gap-2">
          <button t0Button size="sm" type="button" (click)="play()">Play</button>
          @for (preset of presets; track preset.name) {
            <button
              t0Button
              size="sm"
              variant="outline"
              type="button"
              (click)="use(preset.duration, preset.bounce)"
            >
              {{ preset.name }}
            </button>
          }
        </div>
      </div>

      <div class="grid min-w-0 content-start gap-4">
        <svg
          [attr.viewBox]="viewBox"
          preserveAspectRatio="none"
          class="h-40 w-full overflow-visible sm:h-48"
          role="img"
          [attr.aria-label]="curveLabel()"
        >
          <line
            x1="0"
            [attr.y1]="targetY"
            [attr.x2]="width"
            [attr.y2]="targetY"
            class="stroke-border"
            stroke-dasharray="4 4"
            vector-effect="non-scaling-stroke"
          />
          <line
            x1="0"
            [attr.y1]="height"
            [attr.x2]="width"
            [attr.y2]="height"
            class="stroke-border"
            vector-effect="non-scaling-stroke"
          />
          <path
            [attr.d]="path()"
            fill="none"
            class="stroke-primary"
            stroke-width="2"
            stroke-linejoin="round"
            vector-effect="non-scaling-stroke"
          />
        </svg>
        <div
          class="@container flex h-12 overflow-hidden rounded-lg bg-muted/50 p-2"
          aria-hidden="true"
        >
          <div
            #ball
            class="motion-presence motion-slide motion-slide-from-left ms-auto size-8 rounded-full bg-primary"
            [style]="ballStyle()"
          ></div>
        </div>
        <docs-code-block label="CSS" [code]="snippet()" [wrap]="true" />
      </div>
    </div>
  `,
})
export class SpringEditor {
  protected readonly presets = Object.entries(defaultMotionTokens.spring).map(([name, s]) => ({
    name: name.charAt(0).toUpperCase() + name.slice(1),
    ...s,
  }));
  protected readonly duration = signal(defaultMotionTokens.spring.snappy.duration);
  protected readonly bounce = signal(defaultMotionTokens.spring.snappy.bounce);

  protected readonly width = WIDTH;
  protected readonly height = HEIGHT;
  protected readonly targetY = HEIGHT * TOP;
  protected readonly viewBox = `0 0 ${WIDTH} ${HEIGHT}`;

  readonly css = computed(() =>
    springToCss(
      { duration: this.duration(), bounce: this.bounce() },
      { rest: defaultMotionTokens.springRest },
    ),
  );
  protected readonly path = computed(() => {
    const { w0, zeta } = springParams({ duration: this.duration(), bounce: this.bounce() });
    const x = springPosition(w0, zeta);
    const seconds = this.css().durationMs / 1000;
    const span = HEIGHT - this.targetY;
    const points: string[] = [];
    for (let i = 0; i <= 120; i++) {
      const t = i / 120;
      const y = HEIGHT - Math.min(1 + TOP / (1 - TOP), x(t * seconds)) * span;
      points.push(`${(t * WIDTH).toFixed(1)},${y.toFixed(1)}`);
    }
    return `M${points.join(' L')}`;
  });
  protected readonly curveLabel = computed(
    () => `Spring curve over ${this.css().durationMs} milliseconds`,
  );
  protected readonly ballStyle = computed(() => ({
    '--motion-duration': `${this.css().durationMs}ms`,
    '--motion-ease': this.css().easing,
    '--motion-slide-distance': 'calc(100cqw - 2rem)',
  }));
  protected readonly snippet = computed(
    () => `--motion-duration: ${this.css().durationMs}ms;\n--motion-ease: ${this.css().easing};`,
  );
  private readonly ball = viewChild<ElementRef<HTMLElement>>('ball');

  protected use(duration: number, bounce: number): void {
    this.duration.set(duration);
    this.bounce.set(bounce);
  }

  // Replays the enter transition the way ui-sdk would, through data-starting-style.
  protected play(): void {
    const el = this.ball()?.nativeElement;
    if (!el) return;
    el.setAttribute('data-instant', '');
    el.setAttribute('data-starting-style', '');
    el.getBoundingClientRect();
    el.removeAttribute('data-instant');
    el.getBoundingClientRect();
    el.removeAttribute('data-starting-style');
  }
}

import { NgComponentOutlet } from '@angular/common';
import { Component, computed, inject, resource } from '@angular/core';
import {
  defaultMotionTokens,
  motionLevels,
  motionUtilities,
  type MotionLevel,
  type MotionUtility,
  type Timing,
} from '@t0/theme';
import { Button } from '@/components/ui/button/button';
import { MotionSettings } from '../shell/motion-settings';
import { lazy } from '../shell/lazy';
import { ExampleFailed } from '../docs/preview/component-preview';
import { PlainCode } from '../docs/code/plain-code';
import { DocsSegmented, type SegmentedOption } from '../ui/segmented';
import { DocsSlider } from '../ui/slider';
import { DocsSwitch } from '../ui/switch';
import type { LibName } from './lib-demos';
import { MotionDemo } from './motion-demo';
import { MotionTokens } from './motion-tokens';
import { SpringEditor } from './spring-editor';

const capitalize = (s: string) => s.charAt(0).toUpperCase() + s.slice(1);

const ROLES = [
  {
    change: 'Opacity, color, shadow',
    role: 'effects',
    css: 'motion-effects, motion-fade, motion-swap',
    script: 'Nothing: let CSS do it',
  },
  {
    change: 'Place, zoom of something that enters',
    role: 'spatial',
    css: 'motion-presence with motion-slide or motion-zoom, motion-enter, motion-follow, motion-indicator',
    script: "springOf(element, 'spatial')",
  },
  {
    change: 'Size and shape',
    role: 'morph',
    css: 'motion-morph, motion-wipe, motion-draw, motion-roll',
    script: "springOf(element, 'morph'), or t0AutoSize",
  },
  {
    change: 'A panel that opens to its content',
    role: 'collapse',
    css: 'motion-collapse, motion-fold',
    script: 'Nothing: let CSS do it',
  },
  {
    change: 'Anything that leaves',
    role: 'exit',
    css: 'motion-presence and motion-leave take it by themselves',
    script: 't0Presence, then exited',
  },
  {
    change: 'A control under the finger',
    role: 'press',
    css: 'motion-press',
    script: 'Nothing: let CSS do it',
  },
] as const;

const MODES = [
  {
    name: 'full',
    when: 'Levels subtle, default and expressive.',
    what: 'Everything moves, at the speed and the intensity of the level.',
  },
  {
    name: 'still',
    when: 'The system asks for reduced motion, or data-motion="reduced".',
    what: 'A place or a size changes at once. Opacity and color still take their time, so a change is seen.',
  },
  {
    name: 'instant',
    when: 'Level none, or a speed of 0. It wins over reduced motion.',
    what: 'Everything changes at once, opacity and color too.',
  },
] as const;

interface Lib {
  readonly name: LibName;
  readonly note: string;
  readonly code: string;
  readonly wide?: true;
}

/** The motion files of @/lib, in the order to read them. `lib-demos.ts` has the demo of each. */
const LIBS: readonly Lib[] = [
  {
    name: 'motion-policy',
    note: 'The motion settings of an element, for code that animates in a script. Move the settings at the top of this page and the values follow.',
    code: `readonly motion = injectMotion();
// mode: 'full' | 'still' | 'instant'
if (this.motion().mode === 'full') this.play();`,
  },
  {
    name: 'spring',
    note: 'Moves a number on the spring of the motion level. Press the button again halfway: the ball turns around at the speed it has.',
    code: `animateSpring({
  from: 0,
  to: 1,
  spring: springOf(element, 'spatial'),
  onUpdate: (value) => draw(value),
});`,
  },
  {
    name: 'gesture',
    note: 'Drag, hold and scrub for an element that has no ui-sdk part. The rules they follow are in the next section.',
    code: `<div t0Drag #card="t0Drag" [snapPoints]="[0, 84, 168]" aria-label="Card" class="motion-follow"></div>
<button type="button" (click)="card.moveTo(84)">To the middle</button>
<button t0Hold (holdComplete)="archive()" (click)="armed.set(true)">Hold to archive</button>
<span t0Scrub [(value)]="opacity" aria-label="Opacity">Opacity</span>`,
    wide: true,
  },
  {
    name: 'presence',
    note: 'Enter and exit for an element or a row that Angular adds and removes. The row stays until its exit is over, and focus moves to a row that stays.',
    code: `readonly rows = presenceList(this.files, (file) => file.id);

@for (row of rows(); track row.item.id) {
  <li class="motion-presence motion-fade"
    [t0Presence]="row.present" [presenceEnter]="row.added"
    (exited)="row.done()">{{ row.item.name }}</li>
}`,
  },
  {
    name: 'in-view',
    note: 'Reveals content when it scrolls into view, one item after another. What is on the screen when the page opens is never hidden, so these cards move only if you scrolled down to them.',
    code: `<ul t0Stagger>
  @for (card of cards(); track card.id) {
    <li t0StaggerItem t0InView class="motion-reveal">…</li>
  }
</ul>`,
  },
  {
    name: 'highlight',
    note: 'One indicator that glides to the chosen, hovered or focused option. Tabs and a segmented control of ui-sdk have their own.',
    code: `<div uiToggleGroup t0Highlight class="relative isolate flex">
  <span t0HighlightIndicator class="-z-10 rounded-md bg-background"></span>
  <button uiToggle t0HighlightItem value="day">Day</button>
</div>`,
  },
  {
    name: 'auto-size',
    note: 'A box that follows the size of its content. Give it one child, and flow-root so that margins count.',
    code: `<div t0AutoSize class="motion-morph flow-root overflow-clip">
  <div>content that grows and shrinks</div>
</div>`,
  },
  {
    name: 'flip',
    note: 'Items glide to their new places after a sort, a filter or a drop. The file also has injectViewTransition, for a change of the whole page.',
    code: `<ul t0Flip>
  @for (task of tasks(); track task.id) {
    <li [t0FlipItem]="task.id">{{ task.name }}</li>
  }
</ul>`,
  },
  {
    name: 'text',
    note: 'A text whose words enter one after another, and a number that counts to its new value. A screen reader gets one plain copy of each.',
    code: `<h2 t0TextSplit [text]="title()"></h2>
<p t0CountUp [value]="orders()"></p>`,
  },
];

@Component({
  selector: 'docs-motion-page',
  imports: [
    NgComponentOutlet,
    Button,
    ExampleFailed,
    PlainCode,
    DocsSegmented,
    DocsSlider,
    DocsSwitch,
    MotionDemo,
    MotionTokens,
    SpringEditor,
  ],
  templateUrl: './motion-page.html',
})
export class MotionPage {
  protected readonly motion = inject(MotionSettings);
  protected readonly levels: readonly SegmentedOption[] = (
    Object.keys(motionLevels) as MotionLevel[]
  ).map((level) => ({ value: level, label: capitalize(level) }));
  protected readonly utilities = Object.keys(motionUtilities) as MotionUtility[];
  protected readonly level = computed(() => this.motion.state().level);
  protected readonly facts = (() => {
    const { duration, role, exitRatio, exitTravel } = defaultMotionTokens;
    const ms = (t: Timing) => (t.kind === 'tween' ? `${duration[t.duration]} ms` : 'a spring');
    return {
      effects: ms(role.effects),
      exit: ms(role.exit),
      exitTravel: `${Math.round(exitTravel * 100)}%`,
      exitPercent: `${Math.round(exitRatio * 100)}%`,
      press: ms(role.press),
    };
  })();

  protected readonly roles = ROLES;
  protected readonly modes = MODES;
  protected readonly libs = LIBS;
  protected readonly demos = resource({
    loader: () => lazy(async () => (await import('./lib-demos')).LIB_DEMOS),
  });

  protected setLevel(value: string): void {
    if (value in motionLevels) this.motion.setLevel(value as MotionLevel);
  }

  protected readonly globalCss = `:root {
  --motion-speed: 0.8;       /* every duration × 0.8 */
  --motion-intensity: 0.5;   /* every distance, scale and blur × 0.5 */
  --motion-duration-spatial: var(--motion-duration-moderate);
  --motion-ease-spatial: var(--motion-ease-standard);
}`;

  protected readonly levelHtml = `<html data-motion="subtle">  <!-- none | subtle | default | expressive -->
<section data-motion="reduced">  <!-- movement off here, fades stay -->`;

  protected readonly instanceHtml = `<div t0DialogContent
  style="--motion-duration: 500ms; --motion-zoom-from: 0.9; --motion-exit-duration: 120ms">
</div>`;

  protected readonly ownCss = `<!-- A state the page sets: the utility has the timing. -->
<aside class="motion-morph" [class]="wide() ? 'w-80' : 'w-48'">…</aside>

<!-- A look that no utility covers: the tokens of the effects role. -->
<div class="transition-[backdrop-filter] duration-motion-effects
  ease-motion-effects data-open:backdrop-blur-sm">…</div>`;

  protected readonly ownScript = `@Directive({ selector: '[appPan]' })
export class Pan {
  readonly #host = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  #spring?: SpringAnimation;

  constructor() {
    inject(DestroyRef).onDestroy(() => this.#spring?.stop());
  }

  panTo(x: number) {
    const before = this.#spring;
    before?.stop();
    this.#spring = animateSpring({
      from: before?.value() ?? 0,
      velocity: before?.velocity() ?? 0,
      to: x,
      spring: springOf(this.#host), // a jump under reduced motion and at speed 0
      onUpdate: (value) => (this.#host.scrollLeft = value),
    });
  }
}`;
}

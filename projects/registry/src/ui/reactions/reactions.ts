import { Component, Directive, computed, inject, input, linkedSignal } from '@angular/core';
import { Toggle as TogglePrimitive, ToggleGroup as ToggleGroupPrimitive } from '@ui-sdk/angular/toggle';
import type { ClassValue } from 'clsx';
import { AnimatedCounter } from '@/components/ui/animated-counter/animated-counter';
import { override } from '@/lib/utils';

@Directive({
  selector: '[t0Reactions]',
  exportAs: 't0Reactions',
  hostDirectives: [
    {
      directive: ToggleGroupPrimitive,
      inputs: ['value', 'defaultValue', 'multiple', 'deselectable', 'disabled', 'orientation', 'loop', 'controller', 'debug'],
      outputs: ['valueChange', 'beforeValueChange'],
    },
  ],
  host: { '[class]': 'classes()' },
})
export class Reactions {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ToggleGroupPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      'flex flex-wrap items-center gap-1.5 data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-start',
      this.userClass(),
    ),
  );
}

@Component({
  selector: 'button[t0Reaction]',
  exportAs: 't0Reaction',
  hostDirectives: [
    {
      directive: TogglePrimitive,
      inputs: ['pressed', 'defaultPressed', 'value', 'disabled', 'focusableWhenDisabled', 'controller', 'debug'],
      outputs: ['pressedChange', 'beforePressedChange'],
    },
  ],
  host: { '[class]': 'classes()' },
  // The pop is on an element around the emoji, because the press already scales the button.
  // It asks for the text color by name: while an inherited color changes, WebKit holds a pop at its start.
  // The space is not drawn. It parts the emoji and the count in the name of the button.
  template: `
    <span
      class="cn-reaction-emoji inline-flex shrink-0 items-center leading-none text-inherit"
      [class.motion-pop]="pops()"
      (animationend)="rest($event)"
      (animationcancel)="rest($event)"
      ><ng-content /></span
    >&ngsp;<ng-content select="[t0ReactionCount]" />
  `,
})
export class Reaction {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(TogglePrimitive).state;

  /** A reaction that is pressed when the page opens does not pop. One that becomes pressed does. */
  protected readonly pops = linkedSignal<unknown, boolean>({
    source: () => this.state().pressed,
    computation: (pressed, previous) => pressed === true && previous !== undefined,
  });

  /** A pop that is over leaves nothing behind. Else it plays again each time a hidden reaction is shown. */
  protected rest({ target, currentTarget }: Event): void {
    if (target === currentTarget) this.pops.set(false);
  }

  protected readonly classes = computed(() =>
    override(
      'cn-reaction inline-flex w-fit shrink-0 items-center justify-center whitespace-nowrap outline-none motion-press select-none data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0',
      this.userClass(),
    ),
  );
}

/** How many people reacted. It is written short from a thousand on, such as 1.2K. */
@Component({
  selector: '[t0ReactionCount]',
  exportAs: 't0ReactionCount',
  imports: [AnimatedCounter],
  host: { 'data-slot': 'reaction-count', '[class]': 'classes()' },
  template: `<span t0AnimatedCounter [value]="value()" [format]="format()" [locale]="locale()"></span>`,
})
export class ReactionCount {
  readonly value = input.required<number>();
  /** The options of `Intl.NumberFormat`. */
  readonly format = input<Intl.NumberFormatOptions>({ notation: 'compact' });
  /** The language of the format, such as `de-DE`. Unset, it is the `LOCALE_ID` of the app. */
  readonly locale = input<string>();
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('inline-flex', this.userClass()));
}

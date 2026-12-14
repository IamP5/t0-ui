import { Component, Directive, ElementRef, computed, inject, input } from '@angular/core';
import { Toggle as TogglePrimitive, ToggleGroup as ToggleGroupPrimitive } from '@ui-sdk/angular/toggle';
import type { ClassValue } from 'clsx';
import { FormTouch } from '@/lib/form-touch';
import { override } from '@/lib/utils';

@Directive({
  selector: '[t0ChipGroup]',
  exportAs: 't0ChipGroup',
  hostDirectives: [
    {
      directive: ToggleGroupPrimitive,
      inputs: ['value', 'defaultValue', 'multiple', 'deselectable', 'disabled', 'orientation', 'loop', 'controller', 'debug'],
      outputs: ['valueChange', 'beforeValueChange'],
    },
    { directive: FormTouch, outputs: ['touch'] },
  ],
  host: { '[class]': 'classes()', '(focusout)': 'touchWhenLeft($event)' },
})
export class ChipGroup {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ToggleGroupPrimitive).state;
  readonly #element = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
  readonly #touch = inject(FormTouch).touch;

  protected readonly classes = computed(() =>
    override('flex flex-wrap gap-2 data-[orientation=vertical]:flex-col data-[orientation=vertical]:items-start', this.userClass()),
  );

  // The group never takes focus, so the blur FormTouch listens for never reaches it. The field
  // is touched when focus leaves a chip for somewhere outside the group.
  protected touchWhenLeft(event: FocusEvent) {
    if (!this.#element.contains(event.relatedTarget as Node | null)) this.#touch.emit();
  }
}

// The mark opens and closes a grid track, so the width of the chip moves in CSS and is right on the
// server. Three elements, because each has one job: the track, the cut that lets the track be 0, and
// `motion-swap`, whose padding is the space before the text. The track takes the timing of the fade,
// or the mark is readable while its end is still cut off.
@Component({
  selector: 'button[t0Chip]',
  exportAs: 't0Chip',
  hostDirectives: [
    {
      directive: TogglePrimitive,
      inputs: ['pressed', 'defaultPressed', 'value', 'disabled', 'focusableWhenDisabled', 'controller', 'debug'],
      outputs: ['pressedChange', 'beforePressedChange'],
    },
  ],
  host: { '[class]': 'classes()' },
  template: `
    <span
      class="motion-morph grid grid-cols-[0fr] [--motion-duration:var(--motion-duration-effects)] [--motion-ease:var(--motion-ease-effects)] group-data-pressed/chip:grid-cols-[1fr] has-data-[show=idle]:grid-cols-[1fr]"
    >
      <span class="min-w-0 overflow-x-clip">
        <span
          class="motion-swap pe-1.5 align-middle group-data-pressed/chip:*:data-[show=idle]:motion-swap-out not-group-data-pressed/chip:*:data-[show=selected]:motion-swap-out empty:hidden"
        >
          <ng-content select="[data-show]" />
        </span>
      </span>
    </span>
    <span class="inline-flex items-center gap-1.5"><ng-content /></span>
  `,
})
export class Chip {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(TogglePrimitive).state;

  protected readonly classes = computed(() =>
    override(
      'cn-chip group/chip inline-flex w-fit shrink-0 items-center justify-center whitespace-nowrap outline-none motion-press select-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50 data-disabled:pointer-events-none data-disabled:opacity-50 [&_svg]:pointer-events-none [&_svg]:shrink-0',
      this.userClass(),
    ),
  );
}

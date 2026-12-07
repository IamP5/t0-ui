import { Component, computed, inject, input } from '@angular/core';
import {
  Slider as SliderPrimitive,
  SliderControl as SliderControlPrimitive,
  SliderIndicator as SliderIndicatorPrimitive,
  SliderThumb as SliderThumbPrimitive,
  SliderTrack as SliderTrackPrimitive,
} from '@ui-sdk/angular/slider';
import type { ClassValue } from 'clsx';
import { FormTouch } from '@/lib/form-touch';
import { override } from '@/lib/utils';

@Component({
  selector: '[t0Slider]',
  exportAs: 't0Slider',
  imports: [SliderControlPrimitive, SliderIndicatorPrimitive, SliderThumbPrimitive, SliderTrackPrimitive],
  hostDirectives: [
    {
      directive: SliderPrimitive,
      inputs: [
        'value',
        'defaultValue',
        'min',
        'max',
        'step',
        'largeStep',
        'minStepsBetweenThumbs',
        'orientation',
        'thumbAlignment',
        'disabled',
        'readOnly',
        'required',
        'name',
        'form',
        'format',
        'locale',
        'controller',
        'debug',
      ],
      outputs: ['valueChange', 'beforeValueChange', 'valueCommit'],
    },
    { directive: FormTouch, outputs: ['touch'] },
  ],
  // Focus is on the range input inside a thumb, and `blur` does not bubble to the host.
  host: { '[class]': 'classes()', '[attr.aria-label]': 'groupLabel()', '(focusout)': 'touch.emit()' },
  template: `
    <div uiSliderControl [class]="controlClasses">
      <div uiSliderTrack [class]="trackClasses">
        <div uiSliderIndicator [class]="indicatorClasses"></div>
      </div>
      @for (thumb of thumbs(); track thumb.index) {
        <div uiSliderThumb [index]="thumb.index" [aria-label]="thumb.label" [class]="thumbClasses"></div>
      }
    </div>
  `,
})
export class Slider {
  readonly ariaLabel = input<string | undefined>(undefined, { alias: 'aria-label' });
  readonly thumbLabels = input<readonly string[]>([]);
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(SliderPrimitive).state;
  protected readonly touch = inject(FormTouch).touch;

  private readonly count = computed(() => {
    const value = this.state().value;
    return Array.isArray(value) ? value.length : 1;
  });

  // The slider's `aria-label` names the one thumb, or the group when there are several thumbs.
  protected readonly groupLabel = computed(() => (this.count() > 1 ? (this.ariaLabel() ?? null) : null));

  protected readonly thumbs = computed(() =>
    Array.from({ length: this.count() }, (_, index) => ({
      index,
      label: this.thumbLabels()[index] ?? (this.count() > 1 ? undefined : this.ariaLabel()),
    })),
  );

  protected readonly classes = computed(() =>
    override('data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full', this.userClass()),
  );

  protected readonly controlClasses =
    'relative flex w-full touch-none items-center select-none data-disabled:opacity-50 data-[orientation=vertical]:h-full data-[orientation=vertical]:min-h-40 data-[orientation=vertical]:w-auto data-[orientation=vertical]:flex-col';

  protected readonly trackClasses =
    'relative grow overflow-hidden rounded-full bg-muted select-none data-[orientation=horizontal]:h-1 data-[orientation=horizontal]:w-full data-[orientation=vertical]:h-full data-[orientation=vertical]:w-1';

  protected readonly indicatorClasses =
    'bg-primary select-none data-[orientation=horizontal]:h-full data-[orientation=vertical]:w-full';

  protected readonly thumbClasses =
    'relative block size-3 shrink-0 rounded-full border border-ring bg-white ring-ring/50 transition-[color,box-shadow] duration-motion-effects ease-motion-effects select-none after:absolute after:-inset-2 hover:ring-3 focus-visible:ring-3 focus-visible:outline-hidden has-[:focus-visible]:ring-3 active:ring-3 data-disabled:pointer-events-none';
}

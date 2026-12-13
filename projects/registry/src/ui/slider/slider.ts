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
    'cn-slider relative flex w-full touch-none items-center select-none data-disabled:opacity-50 data-[orientation=vertical]:h-full data-[orientation=vertical]:w-auto data-[orientation=vertical]:flex-col';

  protected readonly trackClasses =
    'cn-slider-track relative grow overflow-hidden select-none';

  protected readonly indicatorClasses =
    'cn-slider-range select-none data-[orientation=horizontal]:h-full data-[orientation=vertical]:w-full';

  protected readonly thumbClasses =
    'cn-slider-thumb block shrink-0 duration-motion-effects ease-motion-effects select-none has-[:focus-visible]:ring-3 data-disabled:pointer-events-none';
}

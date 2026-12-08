import { Component } from '@angular/core';
import { Slider } from '@/components/ui/slider/slider';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{ volume: string }> = {
  en: { dir: 'ltr', values: { volume: 'Volume' } },
  ar: { dir: 'rtl', values: { volume: 'مستوى الصوت' } },
  he: { dir: 'rtl', values: { volume: 'עוצמת קול' } },
};

@Component({
  selector: 'docs-slider-rtl-demo',
  imports: [Slider],
  template: `
    <div
      t0Slider
      [attr.dir]="dir()"
      [aria-label]="t().volume"
      [defaultValue]="[75]"
      [max]="100"
      [step]="1"
      class="mx-auto w-full max-w-xs"
    ></div>
  `,
})
export class SliderRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
}

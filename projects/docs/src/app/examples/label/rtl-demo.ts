import { Component } from '@angular/core';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { Label } from '@/components/ui/label/label';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{ label: string }> = {
  en: {
    dir: 'ltr',
    values: {
      label: 'Accept terms and conditions',
    },
  },
  ar: {
    dir: 'rtl',
    values: {
      label: 'قبول الشروط والأحكام',
    },
  },
  he: {
    dir: 'rtl',
    values: {
      label: 'קבל תנאים והגבלות',
    },
  },
};

@Component({
  selector: 'docs-label-rtl-demo',
  imports: [Checkbox, Label],
  template: `
    <div class="flex gap-2" [attr.dir]="dir()">
      <button t0Checkbox id="terms-rtl"></button>
      <label t0Label for="terms-rtl">{{ t().label }}</label>
    </div>
  `,
})
export class LabelRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
}

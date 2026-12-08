import { Component } from '@angular/core';
import { Progress, ProgressLabel, ProgressValue } from '@/components/ui/progress/progress';
import { injectTranslation, type Translations } from '../../docs/preview/language';

// `ar-EG` writes the value in Arabic digits, as upstream's demo does.
const translations: Translations<{ label: string }> = {
  en: { dir: 'ltr', values: { label: 'Upload progress' } },
  ar: { dir: 'rtl', locale: 'ar-EG', values: { label: 'تقدم الرفع' } },
  he: { dir: 'rtl', values: { label: 'התקדמות העלאה' } },
};

@Component({
  selector: 'docs-progress-rtl-demo',
  imports: [Progress, ProgressLabel, ProgressValue],
  template: `
    <div t0Progress [value]="56" [locale]="locale()" class="w-full max-w-sm" [attr.dir]="dir()">
      <span t0ProgressLabel>{{ t().label }}</span>
      <span t0ProgressValue></span>
    </div>
  `,
})
export class ProgressRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly locale = this.#translation.locale;
  protected readonly t = this.#translation.t;
}

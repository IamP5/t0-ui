import { Component } from '@angular/core';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { Textarea } from '@/components/ui/textarea/textarea';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{ label: string; placeholder: string; description: string }> = {
  en: {
    dir: 'ltr',
    values: { label: 'Feedback', placeholder: 'Your feedback helps us improve...', description: 'Share your thoughts about our service.' },
  },
  ar: {
    dir: 'rtl',
    values: { label: 'التعليقات', placeholder: 'تعليقاتك تساعدنا على التحسين...', description: 'شاركنا أفكارك حول خدمتنا.' },
  },
  he: {
    dir: 'rtl',
    values: { label: 'משוב', placeholder: 'המשוב שלך עוזר לנו להשתפר...', description: 'שתף את מחשבותיך על השירות שלנו.' },
  },
};

@Component({
  selector: 'docs-textarea-rtl-demo',
  imports: [Field, FieldDescription, FieldLabel, Textarea],
  template: `
    <div t0Field class="max-w-xs" [attr.dir]="dir()">
      <label t0FieldLabel>{{ t().label }}</label>
      <textarea t0Textarea rows="4" [placeholder]="t().placeholder" [attr.dir]="dir()"></textarea>
      <p t0FieldDescription>{{ t().description }}</p>
    </div>
  `,
})
export class TextareaRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
}

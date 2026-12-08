import { Component } from '@angular/core';
import { Field, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{ apiKey: string; placeholder: string; description: string }> = {
  en: {
    dir: 'ltr',
    values: { apiKey: 'API Key', placeholder: 'sk-...', description: 'Your API key is encrypted and stored securely.' },
  },
  ar: {
    dir: 'rtl',
    values: { apiKey: 'مفتاح API', placeholder: 'sk-...', description: 'مفتاح API الخاص بك مشفر ومخزن بأمان.' },
  },
  he: {
    dir: 'rtl',
    values: { apiKey: 'מפתח API', placeholder: 'sk-...', description: 'מפתח ה-API שלך מוצפן ונשמר בצורה מאובטחת.' },
  },
};

@Component({
  selector: 'docs-input-rtl-demo',
  imports: [Field, FieldDescription, FieldLabel, Input],
  template: `
    <div t0Field [attr.dir]="dir()">
      <label t0FieldLabel>{{ t().apiKey }}</label>
      <input t0Input type="password" [placeholder]="t().placeholder" [attr.dir]="dir()" />
      <p t0FieldDescription>{{ t().description }}</p>
    </div>
  `,
})
export class InputRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
}

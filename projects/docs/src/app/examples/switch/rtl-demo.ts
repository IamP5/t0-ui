import { Component } from '@angular/core';
import { Field, FieldContent, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { Switch } from '@/components/ui/switch/switch';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{ label: string; description: string }> = {
  en: {
    dir: 'ltr',
    values: {
      label: 'Share across devices',
      description: 'Focus is shared across devices, and turns off when you leave the app.',
    },
  },
  ar: {
    dir: 'rtl',
    values: {
      label: 'المشاركة عبر الأجهزة',
      description: 'يتم مشاركة التركيز عبر الأجهزة، ويتم إيقاف تشغيله عند مغادرة التطبيق.',
    },
  },
  he: {
    dir: 'rtl',
    values: {
      label: 'שיתוף בין מכשירים',
      description: 'המיקוד משותף בין מכשירים, וכבה כשאתה עוזב את האפליקציה.',
    },
  },
};

@Component({
  selector: 'docs-switch-rtl-demo',
  imports: [Field, FieldContent, FieldDescription, FieldLabel, Switch],
  template: `
    <div t0Field orientation="horizontal" class="max-w-sm" [attr.dir]="dir()">
      <div t0FieldContent>
        <label t0FieldLabel>{{ t().label }}</label>
        <p t0FieldDescription>{{ t().description }}</p>
      </div>
      <button t0Switch name="switch-focus-mode-rtl"></button>
    </div>
  `,
})
export class SwitchRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
}

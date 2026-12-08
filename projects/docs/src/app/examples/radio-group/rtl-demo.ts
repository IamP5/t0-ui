import { Component } from '@angular/core';
import { Field, FieldContent, FieldDescription, FieldLabel } from '@/components/ui/field/field';
import { Radio, RadioGroup } from '@/components/ui/radio-group/radio-group';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{
  density: string;
  default: string;
  defaultDescription: string;
  comfortable: string;
  comfortableDescription: string;
  compact: string;
  compactDescription: string;
}> = {
  en: {
    dir: 'ltr',
    values: {
      density: 'Density',
      default: 'Default',
      defaultDescription: 'Standard spacing for most use cases.',
      comfortable: 'Comfortable',
      comfortableDescription: 'More space between elements.',
      compact: 'Compact',
      compactDescription: 'Minimal spacing for dense layouts.',
    },
  },
  ar: {
    dir: 'rtl',
    values: {
      density: 'الكثافة',
      default: 'افتراضي',
      defaultDescription: 'تباعد قياسي لمعظم حالات الاستخدام.',
      comfortable: 'مريح',
      comfortableDescription: 'مساحة أكبر بين العناصر.',
      compact: 'مضغوط',
      compactDescription: 'تباعد أدنى للتخطيطات الكثيفة.',
    },
  },
  he: {
    dir: 'rtl',
    values: {
      density: 'צפיפות',
      default: 'ברירת מחדל',
      defaultDescription: 'ריווח סטנדרטי לרוב מקרי השימוש.',
      comfortable: 'נוח',
      comfortableDescription: 'יותר מקום בין האלמנטים.',
      compact: 'קומפקטי',
      compactDescription: 'ריווח מינימלי לפריסות צפופות.',
    },
  },
};

@Component({
  selector: 'docs-radio-group-rtl-demo',
  imports: [Field, FieldContent, FieldDescription, FieldLabel, Radio, RadioGroup],
  template: `
    <div t0RadioGroup [attr.aria-label]="t().density" defaultValue="comfortable" class="w-fit" [attr.dir]="dir()">
      <div t0Field orientation="horizontal">
        <button t0Radio value="default"></button>
        <div t0FieldContent>
          <label t0FieldLabel>{{ t().default }}</label>
          <p t0FieldDescription>{{ t().defaultDescription }}</p>
        </div>
      </div>
      <div t0Field orientation="horizontal">
        <button t0Radio value="comfortable"></button>
        <div t0FieldContent>
          <label t0FieldLabel>{{ t().comfortable }}</label>
          <p t0FieldDescription>{{ t().comfortableDescription }}</p>
        </div>
      </div>
      <div t0Field orientation="horizontal">
        <button t0Radio value="compact"></button>
        <div t0FieldContent>
          <label t0FieldLabel>{{ t().compact }}</label>
          <p t0FieldDescription>{{ t().compactDescription }}</p>
        </div>
      </div>
    </div>
  `,
})
export class RadioGroupRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
}

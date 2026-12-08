import { Component } from '@angular/core';
import { Checkbox } from '@/components/ui/checkbox/checkbox';
import { Field, FieldContent, FieldDescription, FieldGroup, FieldLabel, FieldTitle } from '@/components/ui/field/field';
import { Label } from '@/components/ui/label/label';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{
  acceptTerms: string;
  acceptTermsDescription: string;
  enableNotifications: string;
  enableNotificationsDescription: string;
  withoutDescription: string;
  withDescription: string;
}> = {
  en: {
    dir: 'ltr',
    values: {
      acceptTerms: 'Accept terms and conditions',
      acceptTermsDescription: 'By clicking this checkbox, you agree to the terms.',
      enableNotifications: 'Enable notifications',
      enableNotificationsDescription: 'You can enable or disable notifications at any time.',
      withoutDescription: ', without description',
      withDescription: ', with description',
    },
  },
  ar: {
    dir: 'rtl',
    values: {
      acceptTerms: 'قبول الشروط والأحكام',
      acceptTermsDescription: 'بالنقر على هذا المربع، فإنك توافق على الشروط.',
      enableNotifications: 'تفعيل الإشعارات',
      enableNotificationsDescription: 'يمكنك تفعيل أو إلغاء تفعيل الإشعارات في أي وقت.',
      withoutDescription: '، بدون وصف',
      withDescription: '، مع وصف',
    },
  },
  he: {
    dir: 'rtl',
    values: {
      acceptTerms: 'קבל תנאים והגבלות',
      acceptTermsDescription: 'על ידי לחיצה על תיבת הסימון הזו, אתה מסכים לתנאים.',
      enableNotifications: 'הפעל התראות',
      enableNotificationsDescription: 'אתה יכול להפעיל או להשבית התראות בכל עת.',
      withoutDescription: ', ללא תיאור',
      withDescription: ', עם תיאור',
    },
  },
};

@Component({
  selector: 'docs-checkbox-rtl-demo',
  imports: [Checkbox, Field, FieldContent, FieldDescription, FieldGroup, FieldLabel, FieldTitle, Label],
  template: `
    <div t0FieldGroup class="max-w-sm" [attr.dir]="dir()">
      <div t0Field orientation="horizontal">
        <button t0Checkbox id="terms-checkbox-rtl" name="terms-checkbox"></button>
        <label t0Label for="terms-checkbox-rtl">
          {{ t().acceptTerms }}<span class="sr-only">{{ t().withoutDescription }}</span>
        </label>
      </div>
      <div t0Field orientation="horizontal">
        <button t0Checkbox name="terms-checkbox-2" defaultChecked></button>
        <div t0FieldContent>
          <label t0FieldLabel>
            {{ t().acceptTerms }}<span class="sr-only">{{ t().withDescription }}</span>
          </label>
          <p t0FieldDescription>{{ t().acceptTermsDescription }}</p>
        </div>
      </div>
      <div t0Field orientation="horizontal" disabled>
        <button t0Checkbox name="toggle-checkbox"></button>
        <label t0FieldLabel>{{ t().enableNotifications }}</label>
      </div>
      <label t0FieldLabel>
        <div t0Field orientation="horizontal">
          <button t0Checkbox name="toggle-checkbox-2"></button>
          <div t0FieldContent>
            <div t0FieldTitle>{{ t().enableNotifications }}</div>
            <p t0FieldDescription>{{ t().enableNotificationsDescription }}</p>
          </div>
        </div>
      </label>
    </div>
  `,
})
export class CheckboxRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
}

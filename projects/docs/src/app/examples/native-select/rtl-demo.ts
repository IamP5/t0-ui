import { Component } from '@angular/core';
import { NativeSelect, NativeSelectOption, NativeSelectWrapper } from '@/components/ui/native-select/native-select';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{
  label: string;
  placeholder: string;
  todo: string;
  inProgress: string;
  done: string;
  cancelled: string;
}> = {
  en: {
    dir: 'ltr',
    values: { label: 'Status', placeholder: 'Select status', todo: 'Todo', inProgress: 'In Progress', done: 'Done', cancelled: 'Cancelled' },
  },
  ar: {
    dir: 'rtl',
    values: { label: 'الحالة', placeholder: 'اختر الحالة', todo: 'مهام', inProgress: 'قيد التنفيذ', done: 'منجز', cancelled: 'ملغي' },
  },
  he: {
    dir: 'rtl',
    values: { label: 'סטטוס', placeholder: 'בחר סטטוס', todo: 'לעשות', inProgress: 'בתהליך', done: 'הושלם', cancelled: 'בוטל' },
  },
};

@Component({
  selector: 'docs-native-select-rtl-demo',
  imports: [NativeSelect, NativeSelectOption, NativeSelectWrapper],
  template: `
    <div t0NativeSelectWrapper>
      <select t0NativeSelect [attr.dir]="dir()" [attr.aria-label]="t().label">
        <option t0NativeSelectOption value="">{{ t().placeholder }}</option>
        <option t0NativeSelectOption value="todo">{{ t().todo }}</option>
        <option t0NativeSelectOption value="in-progress">{{ t().inProgress }}</option>
        <option t0NativeSelectOption value="done">{{ t().done }}</option>
        <option t0NativeSelectOption value="cancelled">{{ t().cancelled }}</option>
      </select>
    </div>
  `,
})
export class NativeSelectRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
}

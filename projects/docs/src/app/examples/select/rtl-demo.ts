import { Component, computed, signal } from '@angular/core';
import {
  Select,
  SelectContent,
  SelectGroup,
  SelectGroupLabel,
  SelectItem,
  SelectSeparator,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select/select';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{
  selectFruit: string;
  food: string;
  fruits: string;
  apple: string;
  banana: string;
  blueberry: string;
  grapes: string;
  pineapple: string;
  vegetables: string;
  carrot: string;
  broccoli: string;
  spinach: string;
}> = {
  en: {
    dir: 'ltr',
    values: {
      selectFruit: 'Select a fruit',
      food: 'Food',
      fruits: 'Fruits',
      apple: 'Apple',
      banana: 'Banana',
      blueberry: 'Blueberry',
      grapes: 'Grapes',
      pineapple: 'Pineapple',
      vegetables: 'Vegetables',
      carrot: 'Carrot',
      broccoli: 'Broccoli',
      spinach: 'Spinach',
    },
  },
  ar: {
    dir: 'rtl',
    values: {
      selectFruit: 'اختر فاكهة',
      food: 'طعام',
      fruits: 'الفواكه',
      apple: 'تفاح',
      banana: 'موز',
      blueberry: 'توت أزرق',
      grapes: 'عنب',
      pineapple: 'أناناس',
      vegetables: 'الخضروات',
      carrot: 'جزر',
      broccoli: 'بروكلي',
      spinach: 'سبانخ',
    },
  },
  he: {
    dir: 'rtl',
    values: {
      selectFruit: 'בחר פרי',
      food: 'אוכל',
      fruits: 'פירות',
      apple: 'תפוח',
      banana: 'בננה',
      blueberry: 'אוכמניה',
      grapes: 'ענבים',
      pineapple: 'אננס',
      vegetables: 'ירקות',
      carrot: 'גזר',
      broccoli: 'ברוקולי',
      spinach: 'תרד',
    },
  },
};

@Component({
  selector: 'docs-select-rtl-demo',
  imports: [Select, SelectContent, SelectGroup, SelectGroupLabel, SelectItem, SelectSeparator, SelectTrigger, SelectValue],
  template: `
    <ng-container t0Select [(value)]="fruit">
      <button t0SelectTrigger class="w-32" [attr.dir]="dir()" [attr.aria-label]="t().food">
        <span t0SelectValue [placeholder]="t().selectFruit"></span>
      </button>
      <div t0SelectContent [attr.dir]="dir()" [attr.data-lang]="dir() === 'rtl' ? language() : null">
        <div t0SelectGroup>
          <div t0SelectGroupLabel>{{ t().fruits }}</div>
          @for (item of fruits(); track item.value) {
            <div t0SelectItem [value]="item.value" [label]="item.label">{{ item.label }}</div>
          }
        </div>
        <div t0SelectSeparator></div>
        <div t0SelectGroup>
          <div t0SelectGroupLabel>{{ t().vegetables }}</div>
          @for (item of vegetables(); track item.value) {
            <div t0SelectItem [value]="item.value" [label]="item.label">{{ item.label }}</div>
          }
        </div>
      </div>
    </ng-container>
  `,
})
export class SelectRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly language = this.#translation.language;
  protected readonly t = this.#translation.t;
  protected readonly fruit = signal<string | null>(null);

  protected readonly fruits = computed(() => {
    const t = this.t();
    return [
      { label: t.apple, value: 'apple' },
      { label: t.banana, value: 'banana' },
      { label: t.blueberry, value: 'blueberry' },
      { label: t.grapes, value: 'grapes' },
      { label: t.pineapple, value: 'pineapple' },
    ];
  });

  protected readonly vegetables = computed(() => {
    const t = this.t();
    return [
      { label: t.carrot, value: 'carrot' },
      { label: t.broccoli, value: 'broccoli' },
      { label: t.spinach, value: 'spinach' },
    ];
  });
}

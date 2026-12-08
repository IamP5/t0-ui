import { Component, computed, signal } from '@angular/core';
import {
  Combobox,
  ComboboxChip,
  ComboboxChips,
  ComboboxChipsInput,
  ComboboxContent,
  ComboboxEmpty,
  ComboboxItem,
  ComboboxList,
} from '@/components/ui/combobox/combobox';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const categories = ['technology', 'design', 'business', 'marketing', 'education', 'health'] as const;

type Category = (typeof categories)[number];

const translations: Translations<Record<'label' | 'placeholder' | 'empty' | Category, string>> = {
  en: {
    dir: 'ltr',
    values: {
      label: 'Categories',
      placeholder: 'Add categories',
      empty: 'No categories found.',
      technology: 'Technology',
      design: 'Design',
      business: 'Business',
      marketing: 'Marketing',
      education: 'Education',
      health: 'Health',
    },
  },
  ar: {
    dir: 'rtl',
    values: {
      label: 'الفئات',
      placeholder: 'أضف فئات',
      empty: 'لم يتم العثور على فئات.',
      technology: 'التكنولوجيا',
      design: 'التصميم',
      business: 'الأعمال',
      marketing: 'التسويق',
      education: 'التعليم',
      health: 'الصحة',
    },
  },
  he: {
    dir: 'rtl',
    values: {
      label: 'קטגוריות',
      placeholder: 'הוסף קטגוריות',
      empty: 'לא נמצאו קטגוריות.',
      technology: 'טכנולוגיה',
      design: 'עיצוב',
      business: 'עסקים',
      marketing: 'שיווק',
      education: 'חינוך',
      health: 'בריאות',
    },
  },
};

@Component({
  selector: 'docs-combobox-rtl-demo',
  imports: [
    Combobox,
    ComboboxChip,
    ComboboxChips,
    ComboboxChipsInput,
    ComboboxContent,
    ComboboxEmpty,
    ComboboxItem,
    ComboboxList,
    Field,
    FieldLabel,
  ],
  template: `
    <div t0Field class="mx-auto w-full max-w-xs" [attr.dir]="dir()">
      <label t0FieldLabel>{{ t().label }}</label>
      <ng-container t0Combobox multiple [autoHighlight]="true" [items]="items()" [(value)]="values">
        <div t0ComboboxChips #chips>
          @for (value of values(); track value) {
            <span t0ComboboxChip [value]="value">{{ t()[value] }}</span>
          }
          <input t0ComboboxChipsInput [placeholder]="t().placeholder" />
        </div>
        <div t0ComboboxContent [anchor]="chips" [attr.dir]="dir()" [attr.data-lang]="dir() === 'rtl' ? language() : null">
          <div t0ComboboxEmpty>{{ t().empty }}</div>
          <div t0ComboboxList>
            @for (item of items(); track item.value) {
              <div t0ComboboxItem [value]="item.value" [label]="item.label">{{ item.label }}</div>
            }
          </div>
        </div>
      </ng-container>
    </div>
  `,
})
export class ComboboxRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly language = this.#translation.language;
  protected readonly t = this.#translation.t;
  protected readonly values = signal<Category[]>([categories[0]]);

  protected readonly items = computed(() => {
    const t = this.t();
    return categories.map((value) => ({ value, label: t[value] }));
  });
}

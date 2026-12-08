import { Component, computed } from '@angular/core';
import { injectTranslation, type Translations } from '../../docs/preview/language';

type Teams = Readonly<Record<'teams' | 'design' | 'engineering' | 'marketing' | 'product' | 'research' | 'sales' | 'support' | 'operations' | 'finance' | 'legal', string>>;

const translations: Translations<Teams> = {
  en: {
    dir: 'ltr',
    values: {
      teams: 'Teams',
      design: 'Design',
      engineering: 'Engineering',
      marketing: 'Marketing',
      product: 'Product',
      research: 'Research',
      sales: 'Sales',
      support: 'Support',
      operations: 'Operations',
      finance: 'Finance',
      legal: 'Legal',
    },
  },
  ar: {
    dir: 'rtl',
    values: {
      teams: 'الفرق',
      design: 'تصميم',
      engineering: 'هندسة',
      marketing: 'تسويق',
      product: 'منتج',
      research: 'أبحاث',
      sales: 'مبيعات',
      support: 'دعم',
      operations: 'عمليات',
      finance: 'مالية',
      legal: 'قانوني',
    },
  },
  he: {
    dir: 'rtl',
    values: {
      teams: 'צוותים',
      design: 'עיצוב',
      engineering: 'הנדסה',
      marketing: 'שיווק',
      product: 'מוצר',
      research: 'מחקר',
      sales: 'מכירות',
      support: 'תמיכה',
      operations: 'תפעול',
      finance: 'כספים',
      legal: 'משפטי',
    },
  },
};

@Component({
  selector: 'docs-scroll-fade-rtl-demo',
  template: `
    <div class="mx-auto w-full max-w-xs overflow-hidden rounded-2xl border" [attr.dir]="dir()">
      <div role="region" [attr.aria-label]="t().teams" class="scroll-fade-x no-scrollbar overflow-x-auto">
        <div class="flex w-max gap-1.5 p-1.5">
          @for (tag of tags(); track tag) {
            <div class="shrink-0 rounded-lg bg-muted px-3 py-2.5 text-sm">{{ tag }}</div>
          }
        </div>
      </div>
    </div>
  `,
})
export class ScrollFadeRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
  protected readonly tags = computed(() => {
    const { teams: _, ...tags } = this.t();
    return Object.values(tags);
  });
}

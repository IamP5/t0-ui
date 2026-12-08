import { Component } from '@angular/core';
import { LucideBadgeCheck, LucideChevronRight } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { Item, ItemActions, ItemContent, ItemDescription, ItemLink, ItemMedia, ItemTitle } from '@/components/ui/item/item';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{ basicItem: string; basicItemDesc: string; action: string; verifiedTitle: string }> = {
  en: {
    dir: 'ltr',
    values: {
      basicItem: 'Basic Item',
      basicItemDesc: 'A simple item with title and description.',
      action: 'Action',
      verifiedTitle: 'Your profile has been verified.',
    },
  },
  ar: {
    dir: 'rtl',
    values: {
      basicItem: 'عنصر أساسي',
      basicItemDesc: 'عنصر بسيط يحتوي على عنوان ووصف.',
      action: 'إجراء',
      verifiedTitle: 'تم التحقق من ملفك الشخصي.',
    },
  },
  he: {
    dir: 'rtl',
    values: {
      basicItem: 'פריט בסיסי',
      basicItemDesc: 'פריט פשוט עם כותרת ותיאור.',
      action: 'פעולה',
      verifiedTitle: 'הפרופיל שלך אומת.',
    },
  },
};

@Component({
  selector: 'docs-item-rtl-demo',
  imports: [
    Button,
    Item,
    ItemActions,
    ItemContent,
    ItemDescription,
    ItemLink,
    ItemMedia,
    ItemTitle,
    LucideBadgeCheck,
    LucideChevronRight,
  ],
  template: `
    <div class="flex w-full max-w-md flex-col gap-6" [attr.dir]="dir()">
      <div t0Item variant="outline" [attr.dir]="dir()">
        <div t0ItemContent>
          <div t0ItemTitle>{{ t().basicItem }}</div>
          <p t0ItemDescription>{{ t().basicItemDesc }}</p>
        </div>
        <div t0ItemActions>
          <button t0Button variant="outline" size="sm">{{ t().action }}</button>
        </div>
      </div>
      <a t0ItemLink variant="outline" size="sm" href="#" [attr.dir]="dir()">
        <div t0ItemMedia>
          <svg lucideBadgeCheck class="size-5" />
        </div>
        <div t0ItemContent>
          <div t0ItemTitle>{{ t().verifiedTitle }}</div>
        </div>
        <div t0ItemActions>
          <svg lucideChevronRight class="size-4" />
        </div>
      </a>
    </div>
  `,
})
export class ItemRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
}

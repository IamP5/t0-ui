import { Component } from '@angular/core';
import { LucideBadgeCheck, LucideBookmark } from '@lucide/angular';
import { Badge } from '@/components/ui/badge/badge';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{
  badge: string;
  secondary: string;
  destructive: string;
  outline: string;
  verified: string;
  bookmark: string;
}> = {
  en: {
    dir: 'ltr',
    values: { badge: 'Badge', secondary: 'Secondary', destructive: 'Destructive', outline: 'Outline', verified: 'Verified', bookmark: 'Bookmark' },
  },
  ar: {
    dir: 'rtl',
    values: { badge: 'شارة', secondary: 'ثانوي', destructive: 'مدمر', outline: 'مخطط', verified: 'متحقق', bookmark: 'إشارة مرجعية' },
  },
  he: {
    dir: 'rtl',
    values: { badge: 'תג', secondary: 'משני', destructive: 'הרסני', outline: 'קווי מתאר', verified: 'מאומת', bookmark: 'סימנייה' },
  },
};

@Component({
  selector: 'docs-badge-rtl-demo',
  imports: [Badge, LucideBadgeCheck, LucideBookmark],
  template: `
    <div class="flex w-full flex-wrap justify-center gap-2" [attr.dir]="dir()">
      <span t0Badge>{{ t().badge }}</span>
      <span t0Badge variant="secondary">{{ t().secondary }}</span>
      <span t0Badge variant="destructive">{{ t().destructive }}</span>
      <span t0Badge variant="outline">{{ t().outline }}</span>
      <span t0Badge variant="secondary">
        <svg lucideBadgeCheck data-icon="inline-start" />
        {{ t().verified }}
      </span>
      <span t0Badge variant="outline">
        {{ t().bookmark }}
        <svg lucideBookmark data-icon="inline-end" />
      </span>
    </div>
  `,
})
export class BadgeRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
}

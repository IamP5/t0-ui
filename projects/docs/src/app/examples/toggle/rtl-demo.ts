import { Component } from '@angular/core';
import { LucideBookmark } from '@lucide/angular';
import { Toggle } from '@/components/ui/toggle/toggle';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{ label: string }> = {
  en: { dir: 'ltr', values: { label: 'Bookmark' } },
  ar: { dir: 'rtl', values: { label: 'إشارة مرجعية' } },
  he: { dir: 'rtl', values: { label: 'סימנייה' } },
};

@Component({
  selector: 'docs-toggle-rtl-demo',
  imports: [LucideBookmark, Toggle],
  template: `
    <button t0Toggle aria-label="Toggle bookmark" size="sm" variant="outline" [attr.dir]="dir()">
      <svg lucideBookmark class="group-aria-pressed/toggle:fill-foreground" />
      {{ t().label }}
    </button>
  `,
})
export class ToggleRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
}

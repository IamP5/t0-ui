import { Component, computed, signal } from '@angular/core';
import { MorphSelectContent } from '@/components/ui/morph-select/morph-select';
import { Select, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select/select';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{ size: string; small: string; medium: string; large: string }> = {
  en: { dir: 'ltr', values: { size: 'Size', small: 'Small', medium: 'Medium', large: 'Large' } },
  ar: { dir: 'rtl', values: { size: 'الحجم', small: 'صغير', medium: 'متوسط', large: 'كبير' } },
  he: { dir: 'rtl', values: { size: 'גודל', small: 'קטן', medium: 'בינוני', large: 'גדול' } },
};

@Component({
  selector: 'docs-morph-select-rtl-demo',
  imports: [MorphSelectContent, Select, SelectItem, SelectTrigger, SelectValue],
  template: `
    <ng-container t0Select [(value)]="size">
      <button t0SelectTrigger class="w-32" [attr.dir]="dir()" [attr.aria-label]="t().size"><span t0SelectValue></span></button>
      <div t0MorphSelectContent class="w-56" [attr.dir]="dir()" [attr.data-lang]="dir() === 'rtl' ? language() : null">
        <div class="p-1">
          @for (option of sizes(); track option.value) {
            <div t0SelectItem [value]="option.value" [label]="option.label">{{ option.label }}</div>
          }
        </div>
      </div>
    </ng-container>
  `,
})
export class MorphSelectRtlDemo {
  readonly #translation = injectTranslation(translations);
  protected readonly dir = this.#translation.dir;
  protected readonly language = this.#translation.language;
  protected readonly t = this.#translation.t;
  protected readonly size = signal('medium');
  protected readonly sizes = computed(() => (['small', 'medium', 'large'] as const).map((value) => ({ value, label: this.t()[value] })));
}

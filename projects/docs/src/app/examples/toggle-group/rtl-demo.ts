import { Component } from '@angular/core';
import { ToggleGroup, ToggleGroupItem } from '@/components/ui/toggle-group/toggle-group';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{ view: string; list: string; grid: string; cards: string }> = {
  en: { dir: 'ltr', values: { view: 'View', list: 'List', grid: 'Grid', cards: 'Cards' } },
  ar: { dir: 'rtl', values: { view: 'العرض', list: 'قائمة', grid: 'شبكة', cards: 'بطاقات' } },
  he: { dir: 'rtl', values: { view: 'תצוגה', list: 'רשימה', grid: 'רשת', cards: 'כרטיסים' } },
};

@Component({
  selector: 'docs-toggle-group-rtl-demo',
  imports: [ToggleGroup, ToggleGroupItem],
  template: `
    <div t0ToggleGroup variant="outline" [defaultValue]="['list']" [attr.dir]="dir()" [attr.aria-label]="t().view">
      <button t0ToggleGroupItem value="list" [attr.aria-label]="t().list">{{ t().list }}</button>
      <button t0ToggleGroupItem value="grid" [attr.aria-label]="t().grid">{{ t().grid }}</button>
      <button t0ToggleGroupItem value="cards" [attr.aria-label]="t().cards">{{ t().cards }}</button>
    </div>
  `,
})
export class ToggleGroupRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
}

import { Component } from '@angular/core';
import { Item, ItemContent, ItemMedia, ItemTitle } from '@/components/ui/item/item';
import { Spinner } from '@/components/ui/spinner/spinner';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{ title: string; amount: string }> = {
  en: { dir: 'ltr', values: { title: 'Processing payment...', amount: '$100.00' } },
  ar: { dir: 'rtl', values: { title: 'جاري معالجة الدفع...', amount: '١٠٠.٠٠ دولار' } },
  he: { dir: 'rtl', values: { title: 'מעבד תשלום...', amount: '$100.00' } },
};

@Component({
  selector: 'docs-spinner-rtl-demo',
  imports: [Item, ItemContent, ItemMedia, ItemTitle, Spinner],
  template: `
    <div class="flex w-full max-w-xs flex-col gap-4 [--radius:1rem]" [attr.dir]="dir()">
      <div t0Item variant="muted" [attr.dir]="dir()">
        <div t0ItemMedia>
          <svg t0Spinner />
        </div>
        <div t0ItemContent>
          <div t0ItemTitle class="line-clamp-1">{{ t().title }}</div>
        </div>
        <div t0ItemContent class="flex-none justify-end">
          <span class="text-sm tabular-nums">{{ t().amount }}</span>
        </div>
      </div>
    </div>
  `,
})
export class SpinnerRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
}

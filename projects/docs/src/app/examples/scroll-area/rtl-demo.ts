import { Component } from '@angular/core';
import { ScrollArea } from '@/components/ui/scroll-area/scroll-area';
import { Separator } from '@/components/ui/separator/separator';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{ tags: string }> = {
  en: {
    dir: 'ltr',
    values: {
      tags: 'Tags',
    },
  },
  ar: {
    dir: 'rtl',
    values: {
      tags: 'العلامات',
    },
  },
  he: {
    dir: 'rtl',
    values: {
      tags: 'תגיות',
    },
  },
};

@Component({
  selector: 'docs-scroll-area-rtl-demo',
  imports: [ScrollArea, Separator],
  template: `
    <div t0ScrollArea [label]="t().tags" class="h-72 w-48 rounded-md border" [attr.dir]="dir()">
      <div class="p-4">
        <h4 class="mb-4 text-sm leading-none font-medium">{{ t().tags }}</h4>
        @for (tag of tags; track tag) {
          <div class="text-sm">{{ tag }}</div>
          <div t0Separator class="my-2"></div>
        }
      </div>
    </div>
  `,
})
export class ScrollAreaRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
  protected readonly tags = Array.from({ length: 50 }, (_, index) => 'v1.2.0-beta.' + (50 - index));
}

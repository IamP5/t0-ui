import { Component } from '@angular/core';
import { AspectRatio } from '@/components/ui/aspect-ratio/aspect-ratio';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{ caption: string }> = {
  en: { dir: 'ltr', values: { caption: 'Beautiful landscape' } },
  ar: { dir: 'rtl', values: { caption: 'منظر طبيعي جميل' } },
  he: { dir: 'rtl', values: { caption: 'נוף יפה' } },
};

@Component({
  selector: 'docs-aspect-ratio-rtl-demo',
  imports: [AspectRatio],
  template: `
    <figure class="w-full max-w-sm" [attr.dir]="dir()">
      <div t0AspectRatio [ratio]="16 / 9" class="rounded-lg bg-muted">
        <img
          alt="Photo"
          class="absolute inset-0 size-full rounded-lg object-cover grayscale dark:brightness-20"
          src="https://avatar.vercel.sh/shadcn1"
        />
      </div>
      <figcaption class="mt-2 text-center text-sm text-muted-foreground">{{ t().caption }}</figcaption>
    </figure>
  `,
})
export class AspectRatioRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
}

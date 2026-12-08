import { Component } from '@angular/core';
import { Card, CardContent } from '@/components/ui/card/card';
import {
  Carousel,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  CarouselViewport,
} from '@/components/ui/carousel/carousel';
import { injectTranslation, type Translations } from '../../docs/preview/language';

const translations: Translations<{ label: string }> = {
  en: { dir: 'ltr', values: { label: 'Numbered slides' } },
  ar: { dir: 'rtl', values: { label: 'شرائح مرقمة' } },
  he: { dir: 'rtl', values: { label: 'שקופיות ממוספרות' } },
};

const ARABIC_DIGITS = ['٠', '١', '٢', '٣', '٤', '٥', '٦', '٧', '٨', '٩'];

@Component({
  selector: 'docs-carousel-rtl-demo',
  imports: [Card, CardContent, Carousel, CarouselItem, CarouselNext, CarouselPrevious, CarouselViewport],
  template: `
    <div t0Carousel [attr.dir]="dir()" [attr.aria-label]="t().label" class="w-full max-w-[12rem] sm:max-w-xs">
      <div t0CarouselViewport>
        @for (slide of slides; track slide) {
          <div t0CarouselItem>
            <div class="p-1">
              <div t0Card>
                <div t0CardContent class="flex aspect-square items-center justify-center p-6">
                  <span class="text-4xl font-semibold">{{ format(slide) }}</span>
                </div>
              </div>
            </div>
          </div>
        }
      </div>
      <button t0CarouselPrevious></button>
      <button t0CarouselNext></button>
    </div>
  `,
})
export class CarouselRtlDemo {
  readonly #translation = injectTranslation(translations);

  protected readonly dir = this.#translation.dir;
  protected readonly t = this.#translation.t;
  protected readonly slides = [1, 2, 3, 4, 5];

  protected format(slide: number): string {
    const text = String(slide);
    return this.#translation.language() === 'ar' ? [...text].map((digit) => ARABIC_DIGITS[Number(digit)]).join('') : text;
  }
}

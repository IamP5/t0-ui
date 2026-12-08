import { Component } from '@angular/core';
import { Card, CardContent } from '@/components/ui/card/card';
import {
  Carousel,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  CarouselViewport,
} from '@/components/ui/carousel/carousel';

@Component({
  selector: 'docs-carousel-api-demo',
  imports: [Card, CardContent, Carousel, CarouselItem, CarouselNext, CarouselPrevious, CarouselViewport],
  template: `
    <div class="mx-auto max-w-[10rem] sm:max-w-xs">
      <div t0Carousel #carousel="t0Carousel" aria-label="Slides with a counter" class="w-full max-w-xs">
        <div t0CarouselViewport>
          @for (slide of slides; track slide) {
            <div t0CarouselItem>
              <div t0Card class="m-px">
                <div t0CardContent class="flex aspect-square items-center justify-center p-6">
                  <span class="text-4xl font-semibold">{{ slide }}</span>
                </div>
              </div>
            </div>
          }
        </div>
        <button t0CarouselPrevious></button>
        <button t0CarouselNext></button>
      </div>
      <div class="py-2 text-center text-sm text-muted-foreground">
        Slide {{ carousel.state().page }} of {{ carousel.state().pageCount ?? 0 }}
      </div>
    </div>
  `,
})
export class CarouselApiDemo {
  protected readonly slides = [1, 2, 3, 4, 5];
}

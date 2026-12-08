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
  selector: 'docs-carousel-spacing-demo',
  imports: [Card, CardContent, Carousel, CarouselItem, CarouselNext, CarouselPrevious, CarouselViewport],
  template: `
    <div t0Carousel aria-label="Slides with narrow spacing" class="w-full max-w-[12rem] sm:max-w-xs md:max-w-sm">
      <div
        t0CarouselViewport
        class="group-data-[orientation=horizontal]/carousel:-ml-1 group-data-[orientation=horizontal]/carousel:pl-1"
        contentClass="group-data-[orientation=horizontal]/carousel:-ml-1"
      >
        @for (slide of slides; track slide) {
          <div t0CarouselItem class="basis-1/2 group-data-[orientation=horizontal]/carousel:pl-1 lg:basis-1/3">
            <div class="p-1">
              <div t0Card>
                <div t0CardContent class="flex aspect-square items-center justify-center p-6">
                  <span class="text-2xl font-semibold">{{ slide }}</span>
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
export class CarouselSpacingDemo {
  protected readonly slides = [1, 2, 3, 4, 5];
}

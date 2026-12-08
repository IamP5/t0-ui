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
  selector: 'docs-carousel-orientation-demo',
  imports: [Card, CardContent, Carousel, CarouselItem, CarouselNext, CarouselPrevious, CarouselViewport],
  template: `
    <div t0Carousel align="start" orientation="vertical" aria-label="Vertical slides" class="w-full max-w-xs">
      <div
        t0CarouselViewport
        class="group-data-[orientation=vertical]/carousel:-mt-1 group-data-[orientation=vertical]/carousel:pt-1"
        contentClass="group-data-[orientation=vertical]/carousel:-mt-1 h-[270px]"
      >
        @for (slide of slides; track slide) {
          <div t0CarouselItem class="basis-1/2 group-data-[orientation=vertical]/carousel:pt-1">
            <div class="p-1">
              <div t0Card>
                <div t0CardContent class="flex items-center justify-center p-6">
                  <span class="text-3xl font-semibold">{{ slide }}</span>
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
export class CarouselOrientationDemo {
  protected readonly slides = [1, 2, 3, 4, 5];
}

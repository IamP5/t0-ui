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
  selector: 'docs-carousel-plugin-demo',
  imports: [Card, CardContent, Carousel, CarouselItem, CarouselNext, CarouselPrevious, CarouselViewport],
  template: `
    <div t0Carousel defaultPlaying [interval]="2000" aria-label="Autoplaying slides" class="w-full max-w-[10rem] sm:max-w-xs">
      <div t0CarouselViewport>
        @for (slide of slides; track slide) {
          <div t0CarouselItem>
            <div class="p-1">
              <div t0Card>
                <div t0CardContent class="flex aspect-square items-center justify-center p-6">
                  <span class="text-4xl font-semibold">{{ slide }}</span>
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
export class CarouselPluginDemo {
  protected readonly slides = [1, 2, 3, 4, 5];
}

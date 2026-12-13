import { Component } from '@angular/core';
import { Card, CardContent } from '@/components/ui/card/card';
import {
  Carousel,
  CarouselItem,
  CarouselNext,
  CarouselPrevious,
  CarouselViewport,
  createCarouselController,
} from '@/components/ui/carousel/carousel';

@Component({
  selector: 'docs-carousel-lab',
  imports: [Card, CardContent, Carousel, CarouselItem, CarouselNext, CarouselPrevious, CarouselViewport],
  template: `
    <div class="flex flex-col items-center gap-16 px-12 py-16 contain-inline-size">
      <div t0Carousel aria-label="Three to a view" class="w-full max-w-sm">
        <div t0CarouselViewport>
          @for (slide of slides; track slide) {
            <div t0CarouselItem class="basis-1/3">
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

      <div t0Carousel aria-label="Narrow gaps" class="w-full max-w-sm">
        <div t0CarouselViewport contentClass="-me-1">
          @for (slide of slides; track slide) {
            <div t0CarouselItem class="basis-1/2 pe-1">
              <div class="p-1">
                <div t0Card>
                  <div t0CardContent class="flex aspect-video items-center justify-center p-6">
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

      @for (align of aligns; track align.value) {
        <div t0Carousel [align]="align.value" [attr.aria-label]="align.label" class="w-full max-w-sm">
          <div t0CarouselViewport>
            @for (slide of slides; track slide) {
              <div t0CarouselItem class="basis-3/4">
                <div class="p-1">
                  <div t0Card>
                    <div t0CardContent class="flex aspect-video items-center justify-center p-6">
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
      }

      <div t0Carousel orientation="vertical" aria-label="Vertical stack" class="w-full max-w-xs">
        <div t0CarouselViewport contentClass="h-[200px]">
          @for (slide of slides; track slide) {
            <div t0CarouselItem class="basis-1/2">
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

      <div t0Carousel loop aria-label="Looping round" class="w-full max-w-xs">
        <div t0CarouselViewport>
          @for (slide of slides; track slide) {
            <div t0CarouselItem>
              <div class="p-1">
                <div t0Card>
                  <div t0CardContent class="flex aspect-video items-center justify-center p-6">
                    <span class="text-4xl font-semibold">{{ slide }}</span>
                  </div>
                </div>
              </div>
            </div>
          }
        </div>
        <button t0CarouselPrevious variant="ghost" size="icon"></button>
        <button t0CarouselNext variant="ghost" size="icon"></button>
      </div>

      <div t0Carousel [defaultPage]="3" aria-label="Starting on the third" class="w-full max-w-xs">
        <div t0CarouselViewport>
          @for (slide of slides; track slide) {
            <div t0CarouselItem>
              <div class="p-1">
                <div t0Card>
                  <div t0CardContent class="flex aspect-video items-center justify-center p-6">
                    <span class="text-4xl font-semibold">{{ slide }}</span>
                  </div>
                </div>
              </div>
            </div>
          }
        </div>
        <button t0CarouselPrevious variant="secondary" size="icon-lg"></button>
        <button t0CarouselNext variant="secondary" size="icon-lg"></button>
      </div>

      <div class="flex w-full max-w-xs flex-col gap-2">
        <div class="flex justify-end gap-2">
          <button t0CarouselPrevious [controller]="outside" class="static"></button>
          <button t0CarouselNext [controller]="outside" class="static"></button>
        </div>
        <div t0Carousel [controller]="outside" aria-label="Paged from a header">
          <div t0CarouselViewport>
            @for (slide of slides; track slide) {
              <div t0CarouselItem>
                <div class="p-1">
                  <div t0Card>
                    <div t0CardContent class="flex aspect-video items-center justify-center p-6">
                      <span class="text-4xl font-semibold">{{ slide }}</span>
                    </div>
                  </div>
                </div>
              </div>
            }
          </div>
        </div>
      </div>
    </div>
  `,
})
export class CarouselLab {
  protected readonly slides = [1, 2, 3, 4, 5];
  protected readonly aligns = [
    { value: 'center', label: 'Centered pages' },
    { value: 'end', label: 'Pages lined up at the end' },
  ] as const;
  protected readonly outside = createCarouselController();
}

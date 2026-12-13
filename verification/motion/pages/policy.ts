import { Component, ElementRef, afterNextRender, provideZonelessChangeDetection, signal, viewChild } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Listbox, ListboxItem } from '@ui-sdk/angular/listbox';
import { ScrollAreaScrollToEnd } from '@ui-sdk/angular/scroll-area';
import { bindScrollPicker } from '@ui-sdk/core';
import { Carousel, CarouselItem, CarouselNext, CarouselViewport } from '@/components/ui/carousel/carousel';
import { Drawer, DrawerContent, DrawerTitle, DrawerTrigger } from '@/components/ui/drawer/drawer';
import { ScrollArea } from '@/components/ui/scroll-area/scroll-area';
import { injectMotion } from '@/lib/motion-policy';
import { springOf } from '@/lib/spring';

// The policy for scripts, and the parts of ui-sdk that move by a script and read only the setting of
// the system.
@Component({
  selector: 'app-root',
  imports: [Carousel, CarouselItem, CarouselNext, CarouselViewport, Drawer, DrawerContent, DrawerTitle, DrawerTrigger, Listbox, ListboxItem, ScrollArea, ScrollAreaScrollToEnd],
  template: `
    <div t0Carousel aria-label="Numbers" class="w-60">
      <div id="carousel" t0CarouselViewport>
        @for (n of numbers; track n) {
          <div t0CarouselItem><div class="h-20 border">{{ n }}</div></div>
        }
      </div>
      <button id="carousel-play" t0CarouselNext></button>
    </div>

    <ng-container t0Drawer side="bottom">
      <button id="drawer-play" t0DrawerTrigger>Open</button>
      <div id="drawer" t0DrawerContent><h2 t0DrawerTitle>Title</h2><div class="h-60">Content</div></div>
    </ng-container>

    <div id="picker" #picker uiListbox aria-label="Hour" [(value)]="hour" [keepInView]="false" class="h-[180px] w-40 snap-y snap-mandatory overflow-y-auto py-[72px]">
      @for (n of numbers; track n) {
        <div uiListboxItem class="h-9 snap-center" [value]="n" [id]="n === 6 ? 'picker-play' : 'hour-' + n">{{ n }}</div>
      }
    </div>

    <div t0ScrollArea label="Log" class="h-40 w-40">
      <div id="area" style="height: 900px">Log</div>
      <button id="area-play" uiScrollAreaScrollToEnd>To the end</button>
    </div>
  `,
})
export class App {
  protected readonly numbers = [1, 2, 3, 4, 5, 6, 7, 8];
  protected readonly hour = signal<unknown>(1);
  private readonly picker = viewChild.required('picker', { read: ElementRef });
  readonly motion = injectMotion();
  readonly springOf = springOf;

  constructor() {
    afterNextRender(() => bindScrollPicker(this.picker().nativeElement, { onSelect: (index) => this.hour.set(this.numbers[index]) }));
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });

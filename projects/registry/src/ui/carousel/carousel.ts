import { Component, Directive, computed, inject, input } from '@angular/core';
import { LucideChevronLeft, LucideChevronRight } from '@lucide/angular';
import {
  Carousel as CarouselPrimitive,
  CarouselContent as CarouselContentPrimitive,
  CarouselItem as CarouselItemPrimitive,
  CarouselNext as CarouselNextPrimitive,
  CarouselPrevious as CarouselPreviousPrimitive,
  CarouselViewport as CarouselViewportPrimitive,
} from '@ui-sdk/angular/carousel';
import type { ClassValue } from 'clsx';
import { buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { cn, override } from '@/lib/utils';

export { createCarouselController } from '@ui-sdk/angular/carousel';

// ui-sdk snaps each slide's own box, padding included, so the gutter goes on the side away from the
// edge a slide snaps to. Keyed by orientation and `align`: the row's half, then the slide's.
const rowGutters = {
  'horizontal-start': '-me-4',
  'horizontal-center': '-mx-2',
  'horizontal-end': '-ms-4',
  'vertical-start': '-mb-4 flex-col',
  'vertical-center': '-my-2 flex-col',
  'vertical-end': '-mt-4 flex-col',
} as const;
const slideGutters = {
  'horizontal-start': 'pe-4',
  'horizontal-center': 'px-2',
  'horizontal-end': 'ps-4',
  'vertical-start': 'pb-4',
  'vertical-center': 'py-2',
  'vertical-end': 'pt-4',
} as const;

function injectLayout() {
  const carousel = inject(CarouselPrimitive);
  return computed(() => `${carousel.state().orientation}-${carousel.align() ?? 'start'}` as const);
}

@Directive({
  selector: '[t0Carousel]',
  exportAs: 't0Carousel',
  hostDirectives: [
    {
      directive: CarouselPrimitive,
      inputs: [
        'page',
        'defaultPage',
        'playing',
        'defaultPlaying',
        'interval',
        'orientation',
        'align',
        'slidesPerPage',
        'loop',
        'skipSnaps',
        'dragFree',
        'drag',
        'disabled',
        'controller',
        'debug',
      ],
      outputs: ['pageChange', 'beforePageChange', 'pageChangeComplete', 'playingChange', 'beforePlayingChange'],
    },
  ],
  host: { '[attr.align]': 'null', '[class]': 'classes()' },
})
export class Carousel {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(CarouselPrimitive).state;

  protected readonly classes = computed(() => override(
      'group/carousel relative has-[[data-slot=carousel-viewport]:focus-visible]:ring-3 has-[[data-slot=carousel-viewport]:focus-visible]:ring-ring/50',
      this.userClass(),
    ));
}

// shadcn's CarouselContent draws the viewport and the row of slides inside it. Here the host is the
// viewport, so `class` lands on it, and `contentClass` goes to the row, where shadcn's className goes.
@Component({
  selector: '[t0CarouselViewport]',
  exportAs: 't0CarouselViewport',
  imports: [CarouselContentPrimitive],
  hostDirectives: [CarouselViewportPrimitive],
  host: { '[class]': 'classes()' },
  template: `<div uiCarouselContent [class]="contentClasses()"><ng-content /></div>`,
})
export class CarouselViewport {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly contentClass = input<ClassValue>('');

  readonly state = inject(CarouselViewportPrimitive).state;

  readonly #layout = injectLayout();

  protected readonly classes = computed(() => override('overflow-hidden outline-none', this.userClass()));
  protected readonly contentClasses = computed(() => override(cn('flex', rowGutters[this.#layout()]), this.contentClass()));
}

@Directive({
  selector: '[t0CarouselItem]',
  exportAs: 't0CarouselItem',
  hostDirectives: [CarouselItemPrimitive],
  host: { '[class]': 'classes()' },
})
export class CarouselItem {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(CarouselItemPrimitive).state;
  readonly #layout = injectLayout();

  protected readonly classes = computed(() =>
    override(cn('min-w-0 shrink-0 grow-0 basis-full', slideGutters[this.#layout()]), this.userClass()),
  );
}

@Component({
  selector: 'button[t0CarouselPrevious]',
  exportAs: 't0CarouselPrevious',
  imports: [LucideChevronLeft],
  hostDirectives: [{ directive: CarouselPreviousPrimitive, inputs: ['controller'] }],
  host: {
    '[attr.data-variant]': 'variant()',
    '[attr.data-size]': 'size()',
    '[class]': 'classes()',
  },
  template: `<svg lucideChevronLeft class="rtl:rotate-180" /><span class="sr-only">Previous slide</span>`,
})
export class CarouselPrevious {
  readonly variant = input<ButtonVariant>('outline');
  readonly size = input<ButtonSize>('icon-sm');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(CarouselPreviousPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      cn(
        buttonVariants({ variant: this.variant(), size: this.size() }),
        'cn-carousel-previous absolute touch-manipulation group-data-[orientation=horizontal]/carousel:inset-y-0 group-data-[orientation=horizontal]/carousel:-start-12 group-data-[orientation=horizontal]/carousel:my-auto group-data-[orientation=vertical]/carousel:-top-12 group-data-[orientation=vertical]/carousel:start-1/2 group-data-[orientation=vertical]/carousel:-translate-x-1/2 rtl:group-data-[orientation=vertical]/carousel:translate-x-1/2 group-data-[orientation=vertical]/carousel:rotate-90 data-disabled:pointer-events-none data-disabled:opacity-50',
      ),
      this.userClass(),
    ),
  );
}

@Component({
  selector: 'button[t0CarouselNext]',
  exportAs: 't0CarouselNext',
  imports: [LucideChevronRight],
  hostDirectives: [{ directive: CarouselNextPrimitive, inputs: ['controller'] }],
  host: {
    '[attr.data-variant]': 'variant()',
    '[attr.data-size]': 'size()',
    '[class]': 'classes()',
  },
  template: `<svg lucideChevronRight class="rtl:rotate-180" /><span class="sr-only">Next slide</span>`,
})
export class CarouselNext {
  readonly variant = input<ButtonVariant>('outline');
  readonly size = input<ButtonSize>('icon-sm');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(CarouselNextPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      cn(
        buttonVariants({ variant: this.variant(), size: this.size() }),
        'cn-carousel-next absolute touch-manipulation group-data-[orientation=horizontal]/carousel:inset-y-0 group-data-[orientation=horizontal]/carousel:-end-12 group-data-[orientation=horizontal]/carousel:my-auto group-data-[orientation=vertical]/carousel:-bottom-12 group-data-[orientation=vertical]/carousel:start-1/2 group-data-[orientation=vertical]/carousel:-translate-x-1/2 rtl:group-data-[orientation=vertical]/carousel:translate-x-1/2 group-data-[orientation=vertical]/carousel:rotate-90 data-disabled:pointer-events-none data-disabled:opacity-50',
      ),
      this.userClass(),
    ),
  );
}

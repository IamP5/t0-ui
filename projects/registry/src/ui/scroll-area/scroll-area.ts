import { Component, computed, inject, input } from '@angular/core';
import {
  ScrollArea as ScrollAreaPrimitive,
  ScrollAreaContent as ScrollAreaContentPrimitive,
  ScrollAreaCorner as ScrollAreaCornerPrimitive,
  ScrollAreaScrollbar as ScrollAreaScrollbarPrimitive,
  ScrollAreaThumb as ScrollAreaThumbPrimitive,
  ScrollAreaViewport as ScrollAreaViewportPrimitive,
} from '@ui-sdk/angular/scroll-area';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

@Component({
  selector: '[t0ScrollAreaScrollbar]',
  imports: [ScrollAreaThumbPrimitive],
  hostDirectives: [{ directive: ScrollAreaScrollbarPrimitive, inputs: ['orientation'] }],
  host: { '[class]': 'classes()' },
  template: `<div uiScrollAreaThumb [class]="thumbClasses"></div>`,
})
export class ScrollAreaScrollbar {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly state = inject(ScrollAreaScrollbarPrimitive).state;

  protected readonly thumbClasses = 'relative flex-1 rounded-full bg-border';

  protected readonly classes = computed(() =>
    override(
      'flex touch-none p-px transition-colors duration-motion-effects ease-motion-effects select-none data-[orientation=horizontal]:h-2.5 data-[orientation=horizontal]:flex-col data-[orientation=horizontal]:border-t data-[orientation=horizontal]:border-t-transparent data-[orientation=vertical]:h-full data-[orientation=vertical]:w-2.5 data-[orientation=vertical]:border-s data-[orientation=vertical]:border-s-transparent',
      this.userClass(),
    ),
  );
}

@Component({
  selector: '[t0ScrollArea]',
  imports: [
    ScrollAreaContentPrimitive,
    ScrollAreaCornerPrimitive,
    ScrollAreaScrollbar,
    ScrollAreaViewportPrimitive,
  ],
  hostDirectives: [
    {
      directive: ScrollAreaPrimitive,
      inputs: ['type', 'scrollHideDelay', 'stickToEnd', 'controller', 'debug'],
    },
  ],
  host: { '[class]': 'classes()' },
  template: `
    <section *uiScrollAreaViewport [class]="viewportClasses" [attr.aria-label]="label() || null">
      <div *uiScrollAreaContent><ng-content /></div>
    </section>
    <div t0ScrollAreaScrollbar></div>
    <ng-content select="[t0ScrollAreaScrollbar]" />
    <div uiScrollAreaCorner></div>
  `,
})
export class ScrollArea {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  // A section is a region landmark only while it has a name, so the viewport needs no role.
  readonly label = input<string>();
  readonly state = inject(ScrollAreaPrimitive).state;

  protected readonly viewportClasses =
    'size-full rounded-[inherit] transition-[color,box-shadow] duration-motion-effects ease-motion-effects outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50 focus-visible:outline-1';

  protected readonly classes = computed(() => override('relative', this.userClass()));
}

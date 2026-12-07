import { Component, Directive, computed, forwardRef, inject, input } from '@angular/core';
import { LucideChevronDown } from '@lucide/angular';
import {
  NavigationMenu as NavigationMenuPrimitive,
  NavigationMenuContent as NavigationMenuContentPrimitive,
  NavigationMenuIndicator as NavigationMenuIndicatorPrimitive,
  NavigationMenuItem as NavigationMenuItemPrimitive,
  NavigationMenuLink as NavigationMenuLinkPrimitive,
  NavigationMenuList as NavigationMenuListPrimitive,
  NavigationMenuTrigger as NavigationMenuTriggerPrimitive,
  NavigationMenuViewport as NavigationMenuViewportPrimitive,
} from '@ui-sdk/angular/navigation-menu';
import type { NavigationMenuViewportProps } from '@ui-sdk/angular/navigation-menu';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { POPUP_CONTENT } from '@/lib/popup';
import { cn, override } from '@/lib/utils';

export const navigationMenuTriggerStyle = cva(
  'group/navigation-menu-trigger inline-flex h-9 w-max items-center justify-center rounded-lg px-2.5 py-1.5 text-sm font-medium transition-all outline-none hover:bg-muted focus:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-1 data-disabled:pointer-events-none data-disabled:opacity-50 data-open:bg-muted/50 data-open:hover:bg-muted data-open:focus:bg-muted',
);
export type NavigationMenuTriggerStyle = VariantProps<typeof navigationMenuTriggerStyle>;

// ui-sdk renders every content into one viewport, which moves to the open trigger and takes the
// content's size.
@Directive({
  selector: '[t0NavigationMenuViewport]',
  hostDirectives: [
    {
      directive: NavigationMenuViewportPrimitive,
      inputs: ['side', 'align', 'sideOffset', 'alignOffset', 'collisionPadding', 'arrowPadding', 'anchor', 'container'],
    },
  ],
  host: { '[attr.align]': 'null', '[class]': 'classes()' },
})
export class NavigationMenuViewport {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'relative h-(--viewport-height) w-(--viewport-width) max-w-(--available-width) origin-(--transform-origin) overflow-hidden rounded-lg bg-popover text-popover-foreground shadow ring-1 ring-foreground/10 transition-all transition-[opacity,transform,width,height,scale,translate] duration-motion-spatial ease-motion-spatial outline-none data-ending-style:scale-90 data-ending-style:opacity-0 data-ending-style:duration-motion-exit data-starting-style:scale-90 data-starting-style:opacity-0',
      this.userClass(),
    ),
  );
}

@Component({
  selector: '[t0NavigationMenu]',
  imports: [NavigationMenuViewport],
  hostDirectives: [
    {
      directive: NavigationMenuPrimitive,
      inputs: [
        'value',
        'defaultValue',
        'delay',
        'closeDelay',
        'openOnHover',
        'closeOnSelect',
        'orientation',
        'controller',
        'container',
        'debug',
      ],
      outputs: ['valueChange', 'beforeValueChange', 'openChangeComplete'],
    },
  ],
  host: { '[attr.align]': 'null', '[class]': 'classes()' },
  template: `
    <ng-content />
    <div t0NavigationMenuViewport [align]="align()" [sideOffset]="sideOffset()"></div>
  `,
})
export class NavigationMenu {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  /** How the viewport lines up with the open trigger. */
  readonly align = input<NavigationMenuViewportProps['align']>();
  /** The gap between the open trigger and the viewport, in pixels. */
  readonly sideOffset = input<NavigationMenuViewportProps['sideOffset']>();

  protected readonly classes = computed(() =>
    override('group/navigation-menu relative flex max-w-max flex-1 items-center justify-center', this.userClass()),
  );
}

@Directive({
  selector: '[t0NavigationMenuList]',
  hostDirectives: [NavigationMenuListPrimitive],
  host: { '[class]': 'classes()' },
})
export class NavigationMenuList {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('group flex flex-1 list-none items-center justify-center gap-0', this.userClass()),
  );
}

@Directive({
  selector: '[t0NavigationMenuItem]',
  hostDirectives: [{ directive: NavigationMenuItemPrimitive, inputs: ['value'] }],
  host: { '[class]': 'classes()' },
})
export class NavigationMenuItem {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('relative', this.userClass()));
}

@Component({
  selector: '[t0NavigationMenuTrigger]',
  imports: [LucideChevronDown],
  hostDirectives: [{ directive: NavigationMenuTriggerPrimitive, inputs: ['disabled'] }],
  host: { '[class]': 'classes()' },
  template: `
    <ng-content />
    <svg
      lucideChevronDown
      class="relative top-px ml-1 size-3 transition duration-motion-slow group-data-open/navigation-menu-trigger:rotate-180"
    />
  `,
})
export class NavigationMenuTrigger {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override(cn(navigationMenuTriggerStyle(), 'group'), this.userClass()));
}

@Directive({
  selector: '[t0NavigationMenuContent]',
  exportAs: 't0NavigationMenuContent',
  providers: [{ provide: POPUP_CONTENT, useExisting: forwardRef(() => NavigationMenuContent) }],
  hostDirectives: [
    {
      directive: NavigationMenuContentPrimitive,
      inputs: [
        'side',
        'align',
        'sideOffset',
        'alignOffset',
        'collisionPadding',
        'arrowPadding',
        'anchor',
        'keepMounted',
        'hiddenUntilFound',
        'container',
      ],
    },
  ],
  host: { '[attr.align]': 'null', '[class]': 'classes()' },
})
export class NavigationMenuContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(NavigationMenuContentPrimitive).state;

  // ui-sdk sizes the viewport from the open content, so the content sits at the viewport's corner
  // and takes no size from it. A content moves only while another item takes over, which ui-sdk
  // marks with data-motion. The `!` lets its direction win over the side motion-slide reads.
  protected readonly classes = computed(() =>
    override(
      'motion-presence absolute start-0 top-0 w-max p-1 group-data-[viewport=false]/navigation-menu:rounded-lg group-data-[viewport=false]/navigation-menu:bg-popover group-data-[viewport=false]/navigation-menu:text-popover-foreground group-data-[viewport=false]/navigation-menu:shadow group-data-[viewport=false]/navigation-menu:ring-1 group-data-[viewport=false]/navigation-menu:ring-foreground/10 group-data-[viewport=false]/navigation-menu:motion-fade group-data-[viewport=false]/navigation-menu:motion-zoom data-[motion]:motion-fade data-[motion]:motion-slide data-[motion]:[--motion-slide-distance:13rem] data-[motion$=end]:motion-slide-from-right! data-[motion$=start]:motion-slide-from-left! **:data-[slot=navigation-menu-link]:focus:ring-0 **:data-[slot=navigation-menu-link]:focus:outline-none',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0NavigationMenuLink]',
  hostDirectives: [{ directive: NavigationMenuLinkPrimitive, inputs: ['current', 'closeOnSelect'] }],
  host: { '[class]': 'classes()' },
})
export class NavigationMenuLink {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      "flex items-center gap-2 rounded-lg p-2 text-sm transition-all outline-none hover:bg-muted focus:bg-muted focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:outline-1 data-current:bg-muted/50 data-current:hover:bg-muted data-current:focus:bg-muted in-data-[slot=navigation-menu-content]:rounded-md [&_svg:not([class*='size-'])]:size-4",
      this.userClass(),
    ),
  );
}

@Component({
  selector: '[t0NavigationMenuIndicator]',
  hostDirectives: [{ directive: NavigationMenuIndicatorPrimitive, inputs: ['followHover'] }],
  host: { '[class]': 'classes()' },
  template: `<div class="relative top-[60%] h-2 w-2 rotate-45 rounded-tl-sm bg-border shadow-md"></div>`,
})
export class NavigationMenuIndicator {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'motion-effects absolute top-full left-(--active-item-left) z-1 flex h-1.5 w-(--active-item-width) items-end justify-center overflow-hidden opacity-0 data-visible:opacity-100',
      this.userClass(),
    ),
  );
}

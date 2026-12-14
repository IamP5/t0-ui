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
  'cn-navigation-menu-trigger group/navigation-menu-trigger inline-flex h-9 w-max items-center justify-center outline-none data-disabled:pointer-events-none',
);
export type NavigationMenuTriggerStyle = VariantProps<typeof navigationMenuTriggerStyle>;

// ui-sdk renders every content into one viewport, which moves to the open trigger and takes the
// content's size. The two durations take turns along the list of properties, so `opacity` stands before
// each size and place: under reduced motion only the fade is left.
// ui-sdk writes the place as `left` and `top`, and again for each new size. Only where the size grows
// away from `left` does that stay one target, so elsewhere the viewport is at its new place at once.
// `top` never moves here: a menu that scrolls with the page would lag behind it. That list is a
// `[transition-property:…]`, because `transition-[…]` would also set a duration of its own.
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
      'cn-navigation-menu-popup relative h-(--viewport-height) w-(--viewport-width) max-w-(--available-width) origin-(--transform-origin) overflow-hidden transition-[opacity,width,opacity,height,opacity,scale] ltr:data-[align=start]:[transition-property:opacity,left,opacity,width,opacity,height,opacity,scale] [--viewport-duration:calc(var(--motion-duration-spatial)*var(--motion-speed))] [transition-duration:var(--viewport-duration),calc(var(--viewport-duration)*var(--motion-movement))] ease-motion-spatial data-ending-style:[--viewport-duration:calc(var(--motion-duration-exit)*var(--motion-speed))]',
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
    override('cn-navigation-menu group/navigation-menu relative flex max-w-max flex-1 items-center justify-center', this.userClass()),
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
    override('cn-navigation-menu-list group flex flex-1 list-none items-center justify-center', this.userClass()),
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
      class="cn-navigation-menu-trigger-icon"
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
  // marks with data-motion. The `!` lets its direction win over the side motion-slide reads. `start`
  // and `end` follow the order of the triggers, which a right-to-left page draws from the right.
  // ui-sdk looks for the exit transition as it sets data-ending-style, and Angular writes data-motion
  // after that. So `opacity-0` starts the fade without data-motion. Else ui-sdk finds no transition the
  // first time a content leaves and hides it at once.
  protected readonly classes = computed(() =>
    override(
      'cn-navigation-menu-content absolute start-0 top-0 w-max data-ending-style:opacity-0 rtl:data-[motion$=end]:motion-slide-from-left! rtl:data-[motion$=start]:motion-slide-from-right! **:data-[slot=navigation-menu-link]:focus:ring-0 **:data-[slot=navigation-menu-link]:focus:outline-none',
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
      'cn-navigation-menu-link',
      this.userClass(),
    ),
  );
}

@Component({
  selector: '[t0NavigationMenuIndicator]',
  hostDirectives: [{ directive: NavigationMenuIndicatorPrimitive, inputs: ['followHover'] }],
  host: { '[class]': 'classes()' },
  template: `<div class="cn-navigation-menu-indicator-arrow relative top-[60%] h-2 w-2 rotate-45"></div>`,
})
export class NavigationMenuIndicator {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-navigation-menu-indicator absolute top-full left-(--active-item-left) z-1 flex h-1.5 w-(--active-item-width) items-end justify-center overflow-hidden',
      this.userClass(),
    ),
  );
}

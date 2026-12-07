import { Component, Directive, computed, input } from '@angular/core';
import { LucideChevronRight, LucideEllipsis } from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import type { ClassValue } from 'clsx';
import { cn, override } from '@/lib/utils';

@Directive({
  selector: 'nav[t0Breadcrumb]',
  host: { 'data-slot': 'breadcrumb', 'aria-label': 'breadcrumb', '[class]': 'classes()' },
})
export class Breadcrumb {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => cn(this.userClass()));
}

@Directive({
  selector: 'ol[t0BreadcrumbList]',
  host: { 'data-slot': 'breadcrumb-list', '[class]': 'classes()' },
})
export class BreadcrumbList {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('flex flex-wrap items-center gap-1.5 text-sm wrap-break-word text-muted-foreground', this.userClass()),
  );
}

@Directive({
  selector: 'li[t0BreadcrumbItem]',
  host: { 'data-slot': 'breadcrumb-item', '[class]': 'classes()' },
})
export class BreadcrumbItem {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('inline-flex items-center gap-1', this.userClass()));
}

// A breadcrumb link is a ui-sdk Button, so an agent can find and press it. ui-sdk sets
// `data-slot="button"` on its element, and that wins over a slot written here.
@Directive({
  selector: 'a[t0BreadcrumbLink]',
  host: { '[class]': 'classes()' },
  hostDirectives: [
    {
      directive: ButtonPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'type', 'pendingAnnouncement', 'debug'],
      outputs: ['action'],
    },
  ],
})
export class BreadcrumbLink {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('transition-colors duration-motion-effects ease-motion-effects hover:text-foreground', this.userClass()),
  );
}

@Directive({
  selector: 'span[t0BreadcrumbPage]',
  host: {
    'data-slot': 'breadcrumb-page',
    role: 'link',
    'aria-disabled': 'true',
    'aria-current': 'page',
    '[class]': 'classes()',
  },
})
export class BreadcrumbPage {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('font-normal text-foreground', this.userClass()));
}

@Component({
  selector: 'li[t0BreadcrumbSeparator]',
  imports: [LucideChevronRight],
  host: { 'data-slot': 'breadcrumb-separator', role: 'presentation', 'aria-hidden': 'true', '[class]': 'classes()' },
  template: `<ng-content><svg lucideChevronRight class="rtl:-scale-x-100" /></ng-content>`,
})
export class BreadcrumbSeparator {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('[&>svg]:size-3.5', this.userClass()));
}

@Component({
  selector: 'span[t0BreadcrumbEllipsis]',
  imports: [LucideEllipsis],
  host: { 'data-slot': 'breadcrumb-ellipsis', role: 'presentation', 'aria-hidden': 'true', '[class]': 'classes()' },
  template: `<svg lucideEllipsis /><span class="sr-only">More</span>`,
})
export class BreadcrumbEllipsis {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('flex size-5 items-center justify-center [&>svg]:size-4', this.userClass()),
  );
}

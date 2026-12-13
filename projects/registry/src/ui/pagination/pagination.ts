import { Component, Directive, booleanAttribute, computed, input } from '@angular/core';
import { LucideChevronLeft, LucideChevronRight, LucideEllipsis } from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import type { ClassValue } from 'clsx';
import { buttonVariants, type ButtonSize } from '@/components/ui/button/button';
import { cn, override } from '@/lib/utils';

@Directive({
  selector: 'nav[t0Pagination]',
  host: { 'data-slot': 'pagination', 'aria-label': 'pagination', '[class]': 'classes()' },
})
export class Pagination {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('mx-auto flex w-full justify-center', this.userClass()));
}

@Directive({
  selector: 'ul[t0PaginationContent]',
  host: { 'data-slot': 'pagination-content', '[class]': 'classes()' },
})
export class PaginationContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('cn-pagination-content flex items-center', this.userClass()));
}

@Directive({
  selector: 'li[t0PaginationItem]',
  host: { 'data-slot': 'pagination-item', '[class]': 'classes()' },
})
export class PaginationItem {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => cn(this.userClass()));
}

// A page link is a ui-sdk Button, so an agent can find and press it. ui-sdk sets
// `data-slot="button"` on its element, and that wins over a slot written here.
@Directive({
  selector: 'a[t0PaginationLink]',
  host: {
    '[attr.aria-current]': "isActive() ? 'page' : null",
    '[attr.data-active]': "isActive() ? 'true' : null",
    '[attr.data-variant]': "isActive() ? 'outline' : 'ghost'",
    '[attr.data-size]': 'size()',
    '[class]': 'classes()',
  },
  hostDirectives: [
    {
      directive: ButtonPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'type', 'pendingAnnouncement', 'debug'],
      outputs: ['action'],
    },
  ],
})
export class PaginationLink {
  readonly isActive = input(false, { transform: booleanAttribute });
  readonly size = input<ButtonSize>('icon');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      this.isActive()
        ? buttonVariants({ variant: 'outline', size: this.size() })
        : buttonVariants({ variant: 'ghost', size: this.size() }),
      this.userClass(),
    ),
  );
}

@Component({
  selector: 'a[t0PaginationPrevious]',
  imports: [LucideChevronLeft],
  host: {
    'aria-label': 'Go to previous page',
    '[attr.aria-current]': "isActive() ? 'page' : null",
    '[attr.data-active]': "isActive() ? 'true' : null",
    '[attr.data-variant]': "isActive() ? 'outline' : 'ghost'",
    '[attr.data-size]': 'size()',
    '[class]': 'classes()',
  },
  hostDirectives: [
    {
      directive: ButtonPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'type', 'pendingAnnouncement', 'debug'],
      outputs: ['action'],
    },
  ],
  template: `
    <svg lucideChevronLeft data-icon="inline-start" class="rtl:rotate-180" />
    <span class="hidden sm:block">{{ text() }}</span>
  `,
})
export class PaginationPrevious {
  readonly isActive = input(false, { transform: booleanAttribute });
  readonly size = input<ButtonSize>('default');
  readonly text = input('Previous');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      cn(
        this.isActive()
          ? buttonVariants({ variant: 'outline', size: this.size() })
          : buttonVariants({ variant: 'ghost', size: this.size() }),
        'cn-pagination-previous',
      ),
      this.userClass(),
    ),
  );
}

@Component({
  selector: 'a[t0PaginationNext]',
  imports: [LucideChevronRight],
  host: {
    'aria-label': 'Go to next page',
    '[attr.aria-current]': "isActive() ? 'page' : null",
    '[attr.data-active]': "isActive() ? 'true' : null",
    '[attr.data-variant]': "isActive() ? 'outline' : 'ghost'",
    '[attr.data-size]': 'size()',
    '[class]': 'classes()',
  },
  hostDirectives: [
    {
      directive: ButtonPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'type', 'pendingAnnouncement', 'debug'],
      outputs: ['action'],
    },
  ],
  template: `
    <span class="hidden sm:block">{{ text() }}</span>
    <svg lucideChevronRight data-icon="inline-end" class="rtl:rotate-180" />
  `,
})
export class PaginationNext {
  readonly isActive = input(false, { transform: booleanAttribute });
  readonly size = input<ButtonSize>('default');
  readonly text = input('Next');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      cn(
        this.isActive()
          ? buttonVariants({ variant: 'outline', size: this.size() })
          : buttonVariants({ variant: 'ghost', size: this.size() }),
        'cn-pagination-next',
      ),
      this.userClass(),
    ),
  );
}

@Component({
  selector: 'span[t0PaginationEllipsis]',
  imports: [LucideEllipsis],
  host: { 'data-slot': 'pagination-ellipsis', 'aria-hidden': 'true', '[class]': 'classes()' },
  template: `<svg lucideEllipsis /><span class="sr-only">More pages</span>`,
})
export class PaginationEllipsis {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override("cn-pagination-ellipsis flex items-center justify-center", this.userClass()),
  );
}

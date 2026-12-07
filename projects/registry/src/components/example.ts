import { Component, computed, input } from '@angular/core';
import type { ClassValue } from 'clsx';
import { cn } from '@/lib/utils';

// Angular keeps a static `class` on the host, so `class` styles the host (the backdrop) and
// `contentClass` takes shadcn's `className`, which styles the grid inside it.
@Component({
  selector: '[t0ExampleWrapper]',
  host: { '[class]': 'hostClasses()' },
  template: `<div data-slot="example-wrapper" [class]="classes()"><ng-content /></div>`,
})
export class ExampleWrapper {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly contentClass = input<ClassValue>('');

  protected readonly hostClasses = computed(() =>
    cn('w-full bg-muted dark:bg-background', this.userClass()),
  );

  protected readonly classes = computed(() =>
    cn(
      'mx-auto grid min-h-screen w-full max-w-5xl min-w-0 content-center items-start gap-8 p-4 pt-2 sm:gap-12 sm:p-6 md:grid-cols-2 md:gap-8 lg:p-12 2xl:max-w-6xl',
      this.contentClass(),
    ),
  );
}

// `class` takes shadcn's `containerClassName` and `contentClass` its `className`, for the same reason.
@Component({
  selector: '[t0Example]',
  host: { 'data-slot': 'example', '[class]': 'containerClasses()' },
  template: `
    @if (title()) {
      <div class="px-1.5 py-2 text-xs font-medium text-muted-foreground">{{ title() }}</div>
    }
    <div data-slot="example-content" [class]="classes()"><ng-content /></div>
  `,
})
export class Example {
  readonly title = input<string>();
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly contentClass = input<ClassValue>('');

  protected readonly containerClasses = computed(() =>
    cn(
      'mx-auto flex w-full max-w-lg min-w-0 flex-col gap-1 self-stretch lg:max-w-none',
      this.userClass(),
    ),
  );

  protected readonly classes = computed(() =>
    cn(
      "flex min-w-0 flex-1 flex-col items-start gap-6 rounded-xl bg-card p-12 text-foreground *:[div:not([class*='w-'])]:w-full",
      this.contentClass(),
    ),
  );
}

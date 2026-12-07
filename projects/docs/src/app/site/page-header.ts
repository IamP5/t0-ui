import { Component, Directive, computed, input } from '@angular/core';
import type { ClassValue } from 'clsx';
import { cn } from '@/lib/utils';

@Component({
  selector: 'section[sitePageHeader]',
  host: { '[class]': 'classes()' },
  template: `
    <div class="container-wrapper">
      <div class="container flex flex-col items-center gap-2 px-6 py-8 text-center md:py-16 lg:py-20 xl:gap-4">
        <ng-content />
      </div>
    </div>
  `,
})
export class PageHeader {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  protected readonly classes = computed(() => cn('border-grid', this.userClass()));
}

@Directive({ selector: 'h1[sitePageHeaderHeading]', host: { '[class]': 'classes()' } })
export class PageHeaderHeading {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  protected readonly classes = computed(() =>
    cn(
      'max-w-3xl text-3xl font-semibold tracking-tight text-balance text-primary lg:leading-[1.1] lg:font-semibold xl:text-5xl xl:tracking-tighter',
      this.userClass(),
    ),
  );
}

@Directive({ selector: 'p[sitePageHeaderDescription]', host: { '[class]': 'classes()' } })
export class PageHeaderDescription {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  protected readonly classes = computed(() =>
    cn('max-w-4xl text-base text-balance text-foreground sm:text-lg', this.userClass()),
  );
}

@Directive({ selector: 'div[sitePageActions]', host: { '[class]': 'classes()' } })
export class PageActions {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  protected readonly classes = computed(() =>
    cn('flex w-full items-center justify-center gap-2 pt-2 **:data-[slot=button]:shadow-none', this.userClass()),
  );
}

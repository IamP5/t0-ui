import { Directive, computed, inject, input } from '@angular/core';
import {
  Avatar as AvatarPrimitive,
  AvatarFallback as AvatarFallbackPrimitive,
  AvatarImage as AvatarImagePrimitive,
} from '@ui-sdk/angular/avatar';
import type { ClassValue } from 'clsx';
import { cn, override } from '@/lib/utils';

export type AvatarSize = 'default' | 'sm' | 'lg';

@Directive({
  selector: '[t0Avatar]',
  exportAs: 't0Avatar',
  hostDirectives: [
    {
      directive: AvatarPrimitive,
      inputs: ['debug'],
      outputs: ['loadingStatusChange', 'beforeLoadingStatusChange'],
    },
  ],
  host: { '[attr.data-size]': 'size()', '[class]': 'classes()' },
})
export class Avatar {
  readonly size = input<AvatarSize>('default');
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly state = inject(AvatarPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      'group/avatar relative flex size-8 shrink-0 rounded-full select-none after:absolute after:inset-0 after:rounded-full after:border after:border-border after:mix-blend-darken data-[size=lg]:size-10 data-[size=sm]:size-6 dark:after:mix-blend-lighten',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: 'img[t0AvatarImage]',
  hostDirectives: [AvatarImagePrimitive],
  host: { '[class]': 'classes()' },
})
export class AvatarImage {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly state = inject(AvatarImagePrimitive).state;

  protected readonly classes = computed(() =>
    override('aspect-square size-full rounded-full object-cover', this.userClass()),
  );
}

@Directive({
  selector: '[t0AvatarFallback]',
  hostDirectives: [{ directive: AvatarFallbackPrimitive, inputs: ['delay'] }],
  host: { '[class]': 'classes()' },
})
export class AvatarFallback {
  readonly userClass = input<ClassValue>('', { alias: 'class' });
  readonly state = inject(AvatarFallbackPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      'flex size-full items-center justify-center rounded-full bg-muted text-sm text-muted-foreground group-data-[size=sm]/avatar:text-xs',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0AvatarBadge]',
  host: { 'data-slot': 'avatar-badge', '[class]': 'classes()' },
})
export class AvatarBadge {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      cn(
        'absolute right-0 bottom-0 z-10 inline-flex items-center justify-center rounded-full bg-primary text-primary-foreground bg-blend-color ring-2 ring-background select-none',
        'group-data-[size=sm]/avatar:size-2 group-data-[size=sm]/avatar:[&>svg]:hidden',
        'group-data-[size=default]/avatar:size-2.5 group-data-[size=default]/avatar:[&>svg]:size-2',
        'group-data-[size=lg]/avatar:size-3 group-data-[size=lg]/avatar:[&>svg]:size-2',
      ),
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0AvatarGroup]',
  host: { 'data-slot': 'avatar-group', '[class]': 'classes()' },
})
export class AvatarGroup {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'group/avatar-group flex -space-x-2 *:data-[slot=avatar]:ring-2 *:data-[slot=avatar]:ring-background',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0AvatarGroupCount]',
  host: { 'data-slot': 'avatar-group-count', '[class]': 'classes()' },
})
export class AvatarGroupCount {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'relative flex size-8 shrink-0 items-center justify-center rounded-full bg-muted text-sm text-muted-foreground ring-2 ring-background group-has-data-[size=lg]/avatar-group:size-10 group-has-data-[size=sm]/avatar-group:size-6 [&>svg]:size-4 group-has-data-[size=lg]/avatar-group:[&>svg]:size-5 group-has-data-[size=sm]/avatar-group:[&>svg]:size-3',
      this.userClass(),
    ),
  );
}

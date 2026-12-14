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
      'cn-avatar group/avatar relative flex shrink-0 select-none after:absolute after:inset-0 after:border after:border-border after:mix-blend-darken dark:after:mix-blend-lighten',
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
    override('cn-avatar-image aspect-square size-full object-cover', this.userClass()),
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
      // Once the image has loaded it is there at once, and the fallback fades out over it. So the
      // circle is never empty, and a browser without `transition-discrete` hides the fallback at once.
      'cn-avatar-fallback flex size-full items-center justify-center text-sm group-data-[size=sm]/avatar:text-xs data-[loading-status=loaded]:absolute data-[loading-status=loaded]:inset-0 data-[loading-status=loaded]:opacity-0 data-[loading-status=loaded]:transition-[opacity,display] data-[loading-status=loaded]:transition-discrete data-[loading-status=loaded]:duration-motion-effects data-[loading-status=loaded]:ease-motion-effects',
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
        'cn-avatar-badge absolute end-0 bottom-0 z-10 inline-flex items-center justify-center rounded-full bg-blend-color ring-2 select-none',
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
      'cn-avatar-group-count relative flex shrink-0 items-center justify-center ring-2 ring-background',
      this.userClass(),
    ),
  );
}

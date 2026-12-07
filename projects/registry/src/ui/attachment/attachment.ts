import { Directive, computed, inject, input } from '@angular/core';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { override } from '@/lib/utils';

export const attachmentVariants = cva(
  'group/attachment relative flex w-fit max-w-full min-w-0 shrink-0 flex-wrap rounded-xl border bg-card text-card-foreground transition-colors focus-within:ring-1 focus-within:ring-ring/50 has-[>a,>button]:hover:bg-muted/50 data-[state=error]:border-destructive/30 data-[state=idle]:border-dashed',
  {
    variants: {
      size: {
        default:
          'gap-2 text-sm has-data-[slot=attachment-content]:px-2.5 has-data-[slot=attachment-content]:py-2 has-data-[slot=attachment-media]:p-2',
        sm: 'gap-2.5 text-xs has-data-[slot=attachment-content]:px-2 has-data-[slot=attachment-content]:py-1.5 has-data-[slot=attachment-media]:p-1.5',
        xs: 'gap-1.5 rounded-lg text-xs has-data-[slot=attachment-content]:px-1.5 has-data-[slot=attachment-content]:py-1 has-data-[slot=attachment-media]:p-1',
      },
      orientation: {
        horizontal: 'min-w-40 items-center',
        vertical: 'w-24 flex-col has-data-[slot=attachment-content]:w-30',
      },
    },
    defaultVariants: { size: 'default', orientation: 'horizontal' },
  },
);

export type AttachmentVariants = VariantProps<typeof attachmentVariants>;
export type AttachmentSize = NonNullable<AttachmentVariants['size']>;
export type AttachmentOrientation = NonNullable<AttachmentVariants['orientation']>;
export type AttachmentState = 'idle' | 'uploading' | 'processing' | 'error' | 'done';

export const attachmentMediaVariants = cva(
  "relative flex aspect-square w-10 shrink-0 items-center justify-center overflow-hidden rounded-lg bg-muted text-foreground group-data-[orientation=vertical]/attachment:w-full group-data-[size=sm]/attachment:w-8 group-data-[size=xs]/attachment:w-7 group-data-[size=xs]/attachment:rounded-md group-data-[state=error]/attachment:bg-destructive/10 group-data-[state=error]/attachment:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)] group-data-[orientation=vertical]/attachment:*:data-[slot=spinner]:size-6! [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 group-data-[orientation=vertical]/attachment:[&_svg:not([class*='size-'])]:size-6 group-data-[size=xs]/attachment:[&_svg:not([class*='size-'])]:size-3.5",
  {
    variants: {
      variant: {
        icon: '',
        image:
          'opacity-60 group-data-[state=done]/attachment:opacity-100 group-data-[state=idle]/attachment:opacity-100 *:[img]:aspect-square *:[img]:w-full *:[img]:object-cover',
      },
    },
    defaultVariants: { variant: 'icon' },
  },
);

export type AttachmentMediaVariants = VariantProps<typeof attachmentMediaVariants>;
export type AttachmentMediaVariant = NonNullable<AttachmentMediaVariants['variant']>;

@Directive({
  selector: '[t0AttachmentGroup]',
  host: { 'data-slot': 'attachment-group', '[class]': 'classes()' },
})
export class AttachmentGroup {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'flex min-w-0 scroll-fade-x snap-x snap-mandatory scroll-px-1 scrollbar-none gap-3 overflow-x-auto overscroll-x-contain py-1 *:data-[slot=attachment]:flex-none *:data-[slot=attachment]:snap-start',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0Attachment]',
  host: {
    'data-slot': 'attachment',
    '[attr.data-state]': 'state()',
    '[attr.data-size]': 'size()',
    '[attr.data-orientation]': 'orientation()',
    '[class]': 'classes()',
  },
})
export class Attachment {
  readonly state = input<AttachmentState>('done');
  readonly size = input<AttachmentSize>('default');
  readonly orientation = input<AttachmentOrientation>('horizontal');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(attachmentVariants({ size: this.size(), orientation: this.orientation() }), this.userClass()),
  );
}

@Directive({
  selector: '[t0AttachmentMedia]',
  host: { 'data-slot': 'attachment-media', '[attr.data-variant]': 'variant()', '[class]': 'classes()' },
})
export class AttachmentMedia {
  readonly variant = input<AttachmentMediaVariant>('icon');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(attachmentMediaVariants({ variant: this.variant() }), this.userClass()),
  );
}

@Directive({
  selector: '[t0AttachmentContent]',
  host: { 'data-slot': 'attachment-content', '[class]': 'classes()' },
})
export class AttachmentContent {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'max-w-full min-w-0 flex-1 leading-tight group-data-[orientation=vertical]/attachment:px-1',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0AttachmentTitle]',
  host: { 'data-slot': 'attachment-title', '[class]': 'classes()' },
})
export class AttachmentTitle {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'block max-w-full min-w-0 truncate font-medium group-data-[state=processing]/attachment:shimmer group-data-[state=uploading]/attachment:shimmer',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0AttachmentDescription]',
  host: { 'data-slot': 'attachment-description', '[class]': 'classes()' },
})
export class AttachmentDescription {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'mt-0.5 block max-w-full min-w-0 truncate text-xs text-muted-foreground group-data-[state=error]/attachment:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)]',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0AttachmentActions]',
  host: { 'data-slot': 'attachment-actions', '[class]': 'classes()' },
})
export class AttachmentActions {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'relative z-20 flex shrink-0 items-center group-data-[orientation=vertical]/attachment:absolute group-data-[orientation=vertical]/attachment:top-3 group-data-[orientation=vertical]/attachment:right-3 group-data-[orientation=vertical]/attachment:gap-1',
      this.userClass(),
    ),
  );
}

// ui-sdk's Button sets `data-slot="button"` on its element, and that wins over a slot written here.
@Directive({
  selector: 'button[t0AttachmentAction], a[t0AttachmentAction]',
  exportAs: 't0AttachmentAction',
  hostDirectives: [
    {
      directive: ButtonPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'type', 'pendingAnnouncement', 'debug'],
      outputs: ['action'],
    },
  ],
  host: {
    '[attr.data-variant]': 'variant()',
    '[attr.data-size]': 'size()',
    '[class]': 'classes()',
  },
})
export class AttachmentAction {
  readonly variant = input<ButtonVariant>('ghost');
  readonly size = input<ButtonSize>('icon-xs');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ButtonPrimitive).state;

  protected readonly classes = computed(() =>
    override(buttonVariants({ variant: this.variant(), size: this.size() }), this.userClass()),
  );
}

// The trigger covers the whole attachment, so a press anywhere on it runs the trigger's action.
// The actions sit above it.
@Directive({
  selector: 'button[t0AttachmentTrigger], a[t0AttachmentTrigger]',
  exportAs: 't0AttachmentTrigger',
  hostDirectives: [
    {
      directive: ButtonPrimitive,
      inputs: ['disabled', 'focusableWhenDisabled', 'type', 'pendingAnnouncement', 'debug'],
      outputs: ['action'],
    },
  ],
  host: { '[class]': 'classes()' },
})
export class AttachmentTrigger {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ButtonPrimitive).state;

  protected readonly classes = computed(() => override('absolute inset-0 z-10 outline-none', this.userClass()));
}

import { Component, Directive, computed, inject, input } from '@angular/core';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import {
  Progress as ProgressPrimitive,
  ProgressIndicator as ProgressIndicatorPrimitive,
  ProgressValue as ProgressValuePrimitive,
} from '@ui-sdk/angular/progress';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { buttonVariants, type ButtonSize, type ButtonVariant } from '@/components/ui/button/button';
import { ProgressTrack } from '@/components/ui/progress/progress';
import { override } from '@/lib/utils';

export const attachmentVariants = cva(
  'cn-attachment group/attachment relative flex max-w-full min-w-0 shrink-0 flex-wrap border bg-card text-card-foreground transition-colors has-[>a,>button]:hover:bg-muted/50 data-[state=error]:border-destructive/30 data-[state=idle]:border-dashed',
  {
    variants: {
      size: {
        default:
          'cn-attachment-size-default',
        sm: 'cn-attachment-size-sm',
        xs: 'cn-attachment-size-xs',
      },
      orientation: {
        horizontal: 'cn-attachment-orientation-horizontal items-center',
        vertical: 'cn-attachment-orientation-vertical flex-col',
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
  'cn-attachment-media relative flex aspect-square shrink-0 items-center justify-center overflow-hidden group-data-[state=error]/attachment:bg-destructive/10 group-data-[state=error]/attachment:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)] [&_svg]:pointer-events-none',
  {
    variants: {
      variant: {
        icon: '',
        image:
          'cn-attachment-media-variant-image *:[img]:aspect-square *:[img]:w-full *:[img]:object-cover',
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
      'cn-attachment-group flex min-w-0 scroll-fade-x snap-x snap-mandatory scrollbar-none overflow-x-auto overscroll-x-contain *:data-[slot=attachment]:flex-none *:data-[slot=attachment]:snap-start',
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
      'cn-attachment-content max-w-full min-w-0 flex-1',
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
      'cn-attachment-title block max-w-full min-w-0 truncate group-data-[state=processing]/attachment:shimmer group-data-[state=uploading]/attachment:shimmer',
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
      'cn-attachment-description block max-w-full min-w-0 truncate text-muted-foreground group-data-[state=error]/attachment:text-[color:color-mix(in_oklab,var(--destructive),var(--foreground)_20%)]',
      this.userClass(),
    ),
  );
}

// shadcn has no such part. It stands where the description does and is as tall as one line of it, so the
// attachment keeps its size when the upload starts and ends. `t0ProgressIndicator` holds a transition of
// its own, so the bar is ui-sdk's indicator with `motion-morph`. `data-slot="progress"` is ui-sdk's.
@Component({
  selector: '[t0AttachmentProgress]',
  exportAs: 't0AttachmentProgress',
  imports: [ProgressIndicatorPrimitive, ProgressTrack, ProgressValuePrimitive],
  hostDirectives: [
    {
      directive: ProgressPrimitive,
      inputs: ['value', 'min', 'max', 'format', 'locale', 'getValueLabel', 'debug'],
    },
  ],
  host: { '[class]': 'classes()' },
  template: `
    <div t0ProgressTrack class="h-1 flex-1"><div uiProgressIndicator class="motion-morph h-full bg-primary"></div></div>
    <span uiProgressValue class="min-w-[4ch] shrink-0 text-end tabular-nums"></span>
  `,
})
export class AttachmentProgress {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(ProgressPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      'cn-attachment-description flex min-h-[1lh] max-w-full min-w-0 items-center gap-2 text-muted-foreground',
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
      'cn-attachment-actions flex shrink-0 items-center',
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

  protected readonly classes = computed(() => override('cn-attachment-trigger absolute inset-0 z-10 outline-none', this.userClass()));
}

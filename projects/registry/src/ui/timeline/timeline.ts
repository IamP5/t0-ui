import { Component, Directive, computed, inject, input } from '@angular/core';
import {
  Timeline as TimelinePrimitive,
  TimelineConnector as TimelineConnectorPrimitive,
  TimelineDescription as TimelineDescriptionPrimitive,
  TimelineItem as TimelineItemPrimitive,
  TimelineMarker as TimelineMarkerPrimitive,
  TimelineTime as TimelineTimePrimitive,
  TimelineTitle as TimelineTitlePrimitive,
} from '@ui-sdk/angular/timeline';
import { cva, type VariantProps } from 'class-variance-authority';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

// Two sizes place everything: `--timeline-marker`, the size of a marker, and `--timeline-gap`, the
// space between two events. A connector is as long as the space its event leaves, so both are
// variables and not a `size-*` and a `gap-*` that only one part would know.
export const timelineVariants = cva(
  'group/timeline flex flex-col gap-(--timeline-gap) [--timeline-gap:--spacing(6)] data-[orientation=horizontal]:flex-row data-[orientation=horizontal]:[--timeline-gap:--spacing(4)]',
  {
    variants: {
      variant: {
        default: '[--timeline-marker:--spacing(2.5)]',
        icon: '[--timeline-marker:--spacing(6)]',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export const timelineMarkerVariants = cva(
  'cn-timeline-marker motion-effects absolute start-0 top-(--timeline-marker-top) flex size-(--timeline-marker) items-center justify-center border data-complete:border-primary data-complete:bg-primary data-complete:text-primary-foreground data-current:border-primary data-current:ring-3 data-current:ring-primary/20 data-[orientation=horizontal]:top-0',
  {
    variants: {
      variant: {
        default:
          'border-transparent bg-muted-foreground/60 data-current:bg-background data-upcoming:border-muted-foreground/60 data-upcoming:bg-transparent',
        icon: "cn-timeline-marker-variant-icon text-foreground data-upcoming:text-foreground/70 dark:data-complete:bg-primary [&_svg]:pointer-events-none [&_svg]:shrink-0 [&_svg:not([class*='size-'])]:size-3.5",
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  },
);

export type TimelineVariants = VariantProps<typeof timelineVariants>;
export type TimelineMarkerVariants = VariantProps<typeof timelineMarkerVariants>;
export type TimelineVariant = NonNullable<TimelineVariants['variant']>;

@Directive({
  selector: '[t0Timeline]',
  exportAs: 't0Timeline',
  hostDirectives: [
    { directive: TimelinePrimitive, inputs: ['orientation', 'loop', 'feed', 'busy', 'controller', 'debug'] },
  ],
  host: {
    '[class]': 'classes()',
    '[attr.data-variant]': 'variant()',
  },
})
export class Timeline {
  /** `default` draws a dot for each event. `icon` draws a larger marker with room for an icon. */
  readonly variant = input<TimelineVariant>('default');
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(TimelinePrimitive).state;

  protected readonly classes = computed(() => override(timelineVariants({ variant: this.variant() }), this.userClass()));
}

// The marker and the connector are placed and the rest of an event is in the flow, so anything can
// follow the description. `1lh` is the first line of the title, which the marker is centered on.
@Directive({
  selector: '[t0TimelineItem]',
  exportAs: 't0TimelineItem',
  hostDirectives: [{ directive: TimelineItemPrimitive, inputs: ['value', 'status'] }],
  host: { '[class]': 'classes()' },
})
export class TimelineItem {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(TimelineItemPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      'cn-timeline-item group/timeline-item relative flex flex-col gap-1 ps-[calc(var(--timeline-marker)+--spacing(3))] pt-[calc((max(var(--timeline-marker),1lh)-1lh)/2)] [--timeline-marker-top:calc((max(var(--timeline-marker),1lh)-var(--timeline-marker))/2)] focus-visible:outline-3 focus-visible:outline-offset-4 focus-visible:outline-ring/50 data-[orientation=horizontal]:min-w-0 data-[orientation=horizontal]:flex-1 data-[orientation=horizontal]:ps-0 data-[orientation=horizontal]:pt-[calc(var(--timeline-marker)+--spacing(2))] data-[orientation=horizontal]:wrap-anywhere data-[orientation=horizontal]:hyphens-auto',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0TimelineMarker]',
  exportAs: 't0TimelineMarker',
  hostDirectives: [TimelineMarkerPrimitive],
  host: { '[class]': 'classes()' },
})
export class TimelineMarker {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(TimelineMarkerPrimitive).state;

  private readonly timeline = inject(Timeline, { optional: true });

  protected readonly classes = computed(() =>
    override(timelineMarkerVariants({ variant: this.timeline?.variant() }), this.userClass()),
  );
}

// The line in the color of a complete event is the span, which grows along the connector. It is an
// element because a motion utility has rules for states that a pseudo-element never has.
// It waits for an event that `t0InView` holds back. ui-sdk marks the last event once it runs, so
// the selector on the timeline hides its connector on the server too.
@Component({
  selector: '[t0TimelineConnector]',
  exportAs: 't0TimelineConnector',
  hostDirectives: [TimelineConnectorPrimitive],
  template: `<span
    data-slot="timeline-connector-fill"
    class="motion-morph absolute start-0 top-0 h-0 w-full bg-primary group-data-complete/timeline-connector:not-in-data-[reveal=pending]:h-full group-data-[orientation=horizontal]/timeline-connector:h-full group-data-[orientation=horizontal]/timeline-connector:w-0 group-data-[orientation=horizontal]/timeline-connector:group-data-complete/timeline-connector:not-in-data-[reveal=pending]:w-full"
  ></span>`,
  host: { '[class]': 'classes()' },
})
export class TimelineConnector {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(TimelineConnectorPrimitive).state;

  protected readonly classes = computed(() =>
    override(
      'group/timeline-connector absolute start-[calc((var(--timeline-marker)-1px)/2)] top-[calc(var(--timeline-marker-top)+var(--timeline-marker)+--spacing(1))] bottom-[calc(--spacing(1)-var(--timeline-gap)-var(--timeline-marker-top))] w-px bg-border [[data-last]>&]:hidden data-[orientation=horizontal]:start-[calc(var(--timeline-marker)+--spacing(1))] data-[orientation=horizontal]:end-[calc(--spacing(1)-var(--timeline-gap))] data-[orientation=horizontal]:top-[calc((var(--timeline-marker)-1px)/2)] data-[orientation=horizontal]:bottom-auto data-[orientation=horizontal]:h-px data-[orientation=horizontal]:w-auto [[data-slot=timeline]>:last-child>&]:hidden',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0TimelineTitle]',
  exportAs: 't0TimelineTitle',
  hostDirectives: [TimelineTitlePrimitive],
  host: { '[class]': 'classes()' },
})
export class TimelineTitle {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(TimelineTitlePrimitive).state;

  protected readonly classes = computed(() =>
    override('cn-item-title motion-effects data-upcoming:text-muted-foreground', this.userClass()),
  );
}

@Directive({
  selector: '[t0TimelineTime]',
  exportAs: 't0TimelineTime',
  hostDirectives: [TimelineTimePrimitive],
  host: { '[class]': 'classes()' },
})
export class TimelineTime {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(TimelineTimePrimitive).state;

  protected readonly classes = computed(() =>
    override('cn-timeline-time text-muted-foreground tabular-nums', this.userClass()),
  );
}

@Directive({
  selector: '[t0TimelineDescription]',
  exportAs: 't0TimelineDescription',
  hostDirectives: [TimelineDescriptionPrimitive],
  host: { '[class]': 'classes()' },
})
export class TimelineDescription {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  readonly state = inject(TimelineDescriptionPrimitive).state;

  protected readonly classes = computed(() => override('cn-item-description', this.userClass()));
}

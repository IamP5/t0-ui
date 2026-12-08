import { Component, Directive, computed, input } from '@angular/core';
import { LucideChevronRight } from '@lucide/angular';
import {
  Collapsible as CollapsiblePrimitive,
  CollapsiblePanel as CollapsiblePanelPrimitive,
  CollapsibleTrigger as CollapsibleTriggerPrimitive,
} from '@ui-sdk/angular/collapsible';
import type { ClassValue } from 'clsx';
import { override } from '@/lib/utils';

export type TraceLineStatus = 'running' | 'error' | 'pending';

@Directive({
  selector: '[t0Trace]',
  host: { 'data-slot': 'trace', '[class]': 'classes()' },
})
export class Trace {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'flex w-full min-w-0 flex-col gap-2 *:has-[>[data-slot=trace-line]]:flex *:has-[>[data-slot=trace-line]]:w-fit *:has-[>[data-slot=trace-line]]:max-w-full *:has-[>[data-slot=trace-line]]:min-w-0 *:has-[>[data-slot=trace-line]]:rounded-md *:has-[>[data-slot=trace-line]]:text-start *:has-[>[data-slot=trace-line]]:outline-none *:has-[>[data-slot=trace-line]]:focus-visible:ring-3 *:has-[>[data-slot=trace-line]]:focus-visible:ring-ring/50',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0TraceLine]',
  host: { 'data-slot': 'trace-line', '[attr.data-status]': 'status()', '[class]': 'classes()' },
})
export class TraceLine {
  readonly status = input<TraceLineStatus>();
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'flex w-fit max-w-full min-w-0 items-center gap-2 text-sm text-muted-foreground transition-colors in-[a,button]:cursor-pointer in-[a:hover,button:hover]:text-foreground data-[status=error]:text-destructive data-[status=error]:in-[a:hover,button:hover]:text-destructive data-[status=pending]:opacity-60 data-[status=running]:*:data-[slot=trace-title]:shimmer',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0TraceIcon]',
  host: { 'data-slot': 'trace-icon', 'aria-hidden': 'true', '[class]': 'classes()' },
})
export class TraceIcon {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      "flex size-4 shrink-0 items-center justify-center [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 [[data-slot=trace-title]~&]:-ms-1",
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0TraceTitle]',
  host: { 'data-slot': 'trace-title', '[class]': 'classes()' },
})
export class TraceTitle {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('min-w-0 truncate', this.userClass()));
}

@Directive({
  selector: '[t0TraceDescription]',
  host: { 'data-slot': 'trace-description', '[class]': 'classes()' },
})
export class TraceDescription {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override('shrink-0 text-muted-foreground tabular-nums', this.userClass()),
  );
}

@Directive({
  selector: '[t0TraceCollapsible]',
  hostDirectives: [
    {
      directive: CollapsiblePrimitive,
      inputs: ['open', 'defaultOpen', 'disabled', 'controller'],
      outputs: ['openChange', 'beforeOpenChange', 'openChangeComplete'],
    },
  ],
  host: { '[class]': 'classes()' },
})
export class TraceCollapsible {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override('flex w-full min-w-0 flex-col', this.userClass()));
}

@Component({
  selector: '[t0TraceCollapsibleTrigger]',
  imports: [LucideChevronRight, TraceIcon],
  hostDirectives: [CollapsibleTriggerPrimitive],
  host: { '[class]': 'classes()' },
  template: `
    <ng-content />
    <span t0TraceIcon class="transition-transform group-aria-expanded/trace-collapsible-trigger:rotate-90">
      <svg lucideChevronRight />
    </span>
  `,
})
export class TraceCollapsibleTrigger {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'group/trace-collapsible-trigger flex w-fit max-w-full min-w-0 cursor-pointer items-center gap-1 rounded-md text-start text-muted-foreground transition-colors outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring/50 has-[[data-status=error]]:text-destructive',
      this.userClass(),
    ),
  );
}

// The user class goes to the inner element, as in shadcn: padding on the panel would stop it collapsing to 0.
@Component({
  selector: '[t0TraceCollapsiblePanel]',
  hostDirectives: [
    { directive: CollapsiblePanelPrimitive, inputs: ['keepMounted', 'hiddenUntilFound'] },
  ],
  host: { '[class]': 'classes' },
  template: `<div data-slot="trace-collapsible-content-inner" [class]="innerClasses()"><ng-content /></div>`,
})
export class TraceCollapsiblePanel {
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = 'motion-collapse min-w-0 overflow-hidden';

  protected readonly innerClasses = computed(() =>
    override(
      'mt-2 mb-1 ms-[calc(--spacing(2)-1px)] min-w-0 border-s pe-1 ps-4 leading-relaxed wrap-break-word text-muted-foreground',
      this.userClass(),
    ),
  );
}

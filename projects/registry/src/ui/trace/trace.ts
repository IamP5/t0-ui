import { isPlatformServer } from '@angular/common';
import { Component, DestroyRef, Directive, ElementRef, PLATFORM_ID, afterEveryRender, booleanAttribute, computed, inject, input } from '@angular/core';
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
  host: { 'data-slot': 'trace', '[attr.data-stagger]': "stagger() ? '' : null", '[class]': 'classes()' },
})
export class Trace {
  /** Brings the rows in one after the other when the list appears, as in a panel that opens, and a new row when it is added. */
  readonly stagger = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-trace flex w-full min-w-0 flex-col *:has-[>[data-slot=trace-line]]:flex *:has-[>[data-slot=trace-line]]:w-fit *:has-[>[data-slot=trace-line]]:max-w-full *:has-[>[data-slot=trace-line]]:min-w-0 *:has-[>[data-slot=trace-line]]:text-start *:has-[>[data-slot=trace-line]]:outline-none data-stagger:motion-stagger data-stagger:*:motion-enter data-stagger:*:motion-fade data-stagger:*:motion-slide data-stagger:*:[--motion-slide-distance:var(--motion-distance-sm)]',
      this.userClass(),
    ),
  );

  constructor() {
    if (isPlatformServer(inject(PLATFORM_ID)) || typeof ResizeObserver === 'undefined') return;
    const list = inject<ElementRef<HTMLElement>>(ElementRef).nativeElement;
    // The delay of a row is its place in the list, so a row that comes alone would wait for the rows
    // before it, which are there. It counts from the first row that came with it. The whole list
    // plays again when its panel opens again, so the delays go when the list is out of sight.
    const late = new Set<HTMLElement>();
    const hidden = new ResizeObserver(() => {
      if (list.offsetHeight) return;
      hidden.disconnect();
      for (const row of late) row.style.removeProperty('--motion-delay');
      late.clear();
    });
    inject(DestroyRef).onDestroy(() => hidden.disconnect());

    let known: ReadonlySet<Element> = new Set();
    afterEveryRender({
      mixedReadWrite: () => {
        const rows = this.stagger() ? ([...list.children] as HTMLElement[]) : [];
        const there = rows.filter((row) => known.has(row));
        const added = rows.filter((row) => !known.has(row));
        known = new Set(rows);
        // Rows that are still on their way in keep the order of the list.
        const arriving = () => there.some((row) => row.getAnimations().some((animation) => animation.playState === 'running' && 'animationName' in animation));
        if (!added.length || !there.length || !list.offsetHeight || arriving()) return;
        hidden.observe(list);
        added.forEach((row, index) => {
          row.style.setProperty('--motion-delay', `min(${index} * var(--motion-stagger) * var(--motion-movement), var(--motion-stagger-max))`);
          late.add(row);
        });
      },
    });
  }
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
      'cn-trace-line flex w-fit max-w-full min-w-0 items-center text-muted-foreground transition-colors in-[a,button]:cursor-pointer in-[a:hover,button:hover]:text-foreground data-[status=error]:text-destructive data-[status=error]:in-[a:hover,button:hover]:text-destructive data-[status=pending]:opacity-60 data-[status=running]:*:data-[slot=trace-title]:shimmer',
      this.userClass(),
    ),
  );
}

@Directive({
  selector: '[t0TraceIcon]',
  host: {
    'data-slot': 'trace-icon',
    'aria-hidden': 'true',
    '[attr.data-pulse]': "pulse() ? '' : null",
    '[class]': 'classes()',
  },
})
export class TraceIcon {
  /** Fades the icon out and in while the status of its line is `running`. */
  readonly pulse = input(false, { transform: booleanAttribute });
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() =>
    override(
      'cn-trace-icon flex shrink-0 items-center justify-center [&_svg]:pointer-events-none data-pulse:in-data-[status=running]:motion-pulse',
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
      'cn-trace-collapsible-trigger group/trace-collapsible-trigger flex w-fit max-w-full min-w-0 cursor-pointer items-center text-start text-muted-foreground transition-colors outline-none hover:text-foreground has-[[data-status=error]]:text-destructive',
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

  protected readonly classes = 'cn-trace-collapsible-content motion-collapse min-w-0 overflow-hidden';

  protected readonly innerClasses = computed(() =>
    override(
      'cn-trace-collapsible-content-inner min-w-0 wrap-break-word text-muted-foreground',
      this.userClass(),
    ),
  );
}

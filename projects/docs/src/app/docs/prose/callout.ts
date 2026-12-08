import { Component, computed, input } from '@angular/core';
import { LucideInfo } from '@lucide/angular';
import type { ClassValue } from 'clsx';
import { AlertDescription, AlertTitle, alertVariants } from '@/components/ui/alert/alert';
import { override } from '@/lib/utils';
import type { CalloutNode } from '../content/types';

export type CalloutVariant = 'default' | 'info' | 'warning';

// The box of the alert that the upstream site draws, then the classes of upstream's Callout.
const CALLOUT = override(
  alertVariants(),
  'px-4 py-3 has-[>svg]:gap-x-3 *:[svg]:row-span-1 not-typeset mt-6 w-auto rounded-2xl border-surface bg-surface text-surface-foreground md:-mx-1 **:[a]:font-medium **:[a]:underline **:[a]:decoration-current/30 **:[a]:hover:decoration-current **:[code]:border',
);

// The amber that upstream's chart page passes to its Important note through the class, as chart.md does.
const WARNING = 'bg-amber-50 border-amber-200 dark:bg-amber-950/50 dark:border-amber-950';

// Upstream's Callout: the registry's alert on the surface color, with an optional title over its
// content. Upstream's component gives the three variants one look and writes the variant as
// `data-variant`, and the chart page gives its Important note the amber through its class. Here the warning
// variant also draws that amber, for a warning on a page upstream does not have, such as forms/reactive-forms.
// It is a note and not an alert: the page draws it with the rest of the prose, and a screen
// reader would announce `role="alert"` the moment the page renders.
// An icon sits in a column of its own before the title and the text, 12 px from them, in the first row only as
// upstream's alert draws it, so a callout with no title is as tall as its text.
// Upstream's description wraps its text plainly, so `text-wrap` replaces the part's balanced and pretty wrapping.
@Component({
  selector: '[docsCallout]',
  imports: [AlertDescription, AlertTitle, LucideInfo],
  host: { 'data-slot': 'alert', role: 'note', '[attr.data-variant]': 'variant()', '[class]': 'classes()' },
  template: `
    @if (icon(); as icon) {
      @switch (icon.name) {
        @case ('info') {
          <svg lucideInfo aria-hidden="true" [class]="icon.className ?? ''" />
        }
      }
    }
    @if (title(); as title) {
      <div t0AlertTitle class="line-clamp-1 min-h-4 tracking-tight">{{ title }}</div>
    }
    <div t0AlertDescription class="group-has-[>svg]/alert:col-start-2 grid justify-items-start gap-1 text-wrap text-card-foreground/80 md:text-wrap [&_p]:leading-relaxed [&_p:not(:last-child)]:mb-0">
      <ng-content />
    </div>
  `,
})
export class Callout {
  readonly variant = input<CalloutVariant>('default');
  readonly title = input<string | null>(null);
  readonly icon = input<CalloutNode['icon']>(null);
  readonly userClass = input<ClassValue>('', { alias: 'class' });

  protected readonly classes = computed(() => override(override(CALLOUT, this.variant() === 'warning' ? WARNING : ''), this.userClass()));
}

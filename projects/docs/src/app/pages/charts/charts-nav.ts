import { Component, input } from '@angular/core';
import { RouterLink } from '@angular/router';
import { ScrollArea, ScrollAreaScrollbar } from '@/components/ui/scroll-area/scroll-area';
import { CHART_GROUPS } from './charts';

// Upstream's ChartsNav: one link for each chart type, the current one in the primary color.
@Component({
  selector: 'docs-charts-nav',
  imports: [RouterLink, ScrollArea, ScrollAreaScrollbar],
  host: { class: 'relative block overflow-hidden' },
  template: `
    <nav t0ScrollArea aria-label="Chart types" class="max-w-[600px] lg:max-w-none">
      <div class="flex items-center">
        @for (group of groups; track group.type) {
          <a
            [routerLink]="['/charts', group.type]"
            fragment="charts"
            [attr.data-active]="group.type === active()"
            [attr.aria-current]="group.type === active() ? 'page' : null"
            class="flex h-7 shrink-0 items-center justify-center px-4 text-center text-base font-medium text-muted-foreground transition-colors hover:text-primary data-[active=true]:text-primary"
          >
            {{ group.label }}
          </a>
        }
      </div>
      <div t0ScrollAreaScrollbar orientation="horizontal" class="invisible"></div>
    </nav>
  `,
})
export class ChartsNav {
  /** The type of the page. */
  readonly active = input.required<string>();

  protected readonly groups = CHART_GROUPS;
}

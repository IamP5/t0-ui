import { Component } from '@angular/core';
import { LucideArrowUpRight, LucideChevronRight, LucideFileText, LucideGlobe } from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Trace, TraceIcon, TraceLine, TraceTitle } from '@/components/ui/trace/trace';

@Component({
  selector: 'docs-trace-link-demo',
  imports: [ButtonPrimitive, LucideArrowUpRight, LucideChevronRight, LucideFileText, LucideGlobe, Trace, TraceIcon, TraceLine, TraceTitle],
  template: `
    <div t0Trace class="max-w-sm">
      <a uiButton href="#link">
        <span t0TraceLine>
          <span t0TraceIcon><svg lucideFileText /></span>
          <span t0TraceTitle>Read apps/v4/lib/docs.ts</span>
          <span t0TraceIcon><svg lucideChevronRight /></span>
        </span>
      </a>
      <a uiButton href="https://docs.astro.build/en/install-and-setup/" target="_blank" rel="noreferrer">
        <span t0TraceLine>
          <span t0TraceIcon><svg lucideGlobe /></span>
          <span t0TraceTitle>Install Astro | docs.astro.build<span class="sr-only"> (opens in a new tab)</span></span>
          <span t0TraceIcon><svg lucideArrowUpRight /></span>
        </span>
      </a>
    </div>
  `,
})
export class TraceLinkDemo {}

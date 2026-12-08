import { Component } from '@angular/core';
import { LucideArrowUpRight, LucideGlobe } from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import {
  Trace,
  TraceCollapsible,
  TraceCollapsiblePanel,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from '@/components/ui/trace/trace';

@Component({
  selector: 'docs-trace-sources-demo',
  imports: [
    ButtonPrimitive,
    LucideArrowUpRight,
    LucideGlobe,
    Trace,
    TraceCollapsible,
    TraceCollapsiblePanel,
    TraceCollapsibleTrigger,
    TraceIcon,
    TraceLine,
    TraceTitle,
  ],
  template: `
    <div class="w-full max-w-sm">
      <div t0TraceCollapsible defaultOpen>
        <button t0TraceCollapsibleTrigger>
          <span t0TraceLine>
            <span t0TraceIcon><svg lucideGlobe /></span>
            <span t0TraceTitle>Used {{ sources.length }} sources</span>
          </span>
        </button>
        <div t0TraceCollapsiblePanel>
          <div t0Trace>
            @for (source of sources; track source.href) {
              <a uiButton [href]="source.href" target="_blank" rel="noreferrer">
                <span t0TraceLine>
                  <span t0TraceIcon><svg lucideGlobe /></span>
                  <span t0TraceTitle>{{ source.title }}<span class="sr-only"> (opens in a new tab)</span></span>
                  <span t0TraceIcon><svg lucideArrowUpRight /></span>
                </span>
              </a>
            }
          </div>
        </div>
      </div>
    </div>
  `,
})
export class TraceSourcesDemo {
  protected readonly sources = [
    { title: 'Install Astro | docs.astro.build', href: 'https://docs.astro.build/en/install-and-setup/' },
    { title: 'create-astro | npmjs.com', href: 'https://www.npmjs.com/package/create-astro' },
    { title: 'Settings: minimumReleaseAge | pnpm.io', href: 'https://pnpm.io/settings#minimumreleaseage' },
  ];
}

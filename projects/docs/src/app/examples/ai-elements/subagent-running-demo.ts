import { Component } from '@angular/core';
import { LucideCircleCheck, LucideLoaderCircle } from '@lucide/angular';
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
  selector: 'docs-ai-elements-subagent-running-demo',
  imports: [LucideCircleCheck, LucideLoaderCircle, Trace, TraceCollapsible, TraceCollapsiblePanel, TraceCollapsibleTrigger, TraceIcon, TraceLine, TraceTitle],
  template: `
    <div t0Trace class="max-w-sm">
      <div t0TraceCollapsible defaultOpen>
        <button t0TraceCollapsibleTrigger>
          <span t0TraceLine status="running">
            <span t0TraceIcon><svg lucideLoaderCircle class="animate-spin" /></span>
            <span t0TraceTitle>Running the research agent</span>
          </span>
        </button>
        <div t0TraceCollapsiblePanel keepMounted>
          <div t0Trace>
            <span t0TraceLine>
              <span t0TraceIcon><svg lucideCircleCheck /></span>
              <span t0TraceTitle>Ran grep -rn cacheKey scripts</span>
            </span>
            <span t0TraceLine status="running">
              <span t0TraceIcon><svg lucideLoaderCircle class="animate-spin" /></span>
              <span t0TraceTitle>Running sed -n 13,15p scripts/optimize-images.ts</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class AiElementsSubagentRunningDemo {}

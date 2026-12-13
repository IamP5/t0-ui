import { Component } from '@angular/core';
import { LucideCircleCheck } from '@lucide/angular';
import { Badge } from '@/components/ui/badge/badge';
import {
  Trace,
  TraceCollapsible,
  TraceCollapsiblePanel,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from '@/components/ui/trace/trace';

@Component({
  selector: 'docs-ai-elements-subagent-details-demo',
  imports: [Badge, LucideCircleCheck, Trace, TraceCollapsible, TraceCollapsiblePanel, TraceCollapsibleTrigger, TraceDescription, TraceIcon, TraceLine, TraceTitle],
  template: `
    <div t0Trace class="max-w-sm">
      <div t0TraceCollapsible defaultOpen>
        <button t0TraceCollapsibleTrigger>
          <span t0TraceLine>
            <span t0TraceIcon><svg lucideCircleCheck /></span>
            <span t0TraceTitle>Ran the research agent</span>
            <span t0TraceDescription>48s</span>
          </span>
        </button>
        <div t0TraceCollapsiblePanel keepMounted [class]="'flex flex-col gap-3'">
          <div class="flex flex-wrap gap-1.5">
            <span t0Badge variant="secondary">anthropic/claude-sonnet-4.5</span>
            <span t0Badge variant="outline" class="font-mono">runCommand</span>
          </div>
          <p>Find out why image optimization reruns on every deploy.</p>
          <div t0Trace>
            <span t0TraceLine>
              <span t0TraceIcon><svg lucideCircleCheck /></span>
              <span t0TraceTitle>Ran grep -rn cacheKey scripts</span>
            </span>
            <span t0TraceLine>
              <span t0TraceIcon><svg lucideCircleCheck /></span>
              <span t0TraceTitle>Ran sed -n 13,15p scripts/optimize-images.ts</span>
            </span>
          </div>
          <p>The cache is keyed on the commit SHA.</p>
        </div>
      </div>
    </div>
  `,
})
export class AiElementsSubagentDetailsDemo {}

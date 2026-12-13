import { Component } from '@angular/core';
import { LucideCircleCheck } from '@lucide/angular';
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
  selector: 'docs-ai-elements-reasoning-duration-demo',
  imports: [LucideCircleCheck, Trace, TraceCollapsible, TraceCollapsiblePanel, TraceCollapsibleTrigger, TraceDescription, TraceIcon, TraceLine, TraceTitle],
  template: `
    <div t0Trace class="max-w-sm">
      <div t0TraceCollapsible>
        <button t0TraceCollapsibleTrigger>
          <span t0TraceLine>
            <span t0TraceIcon><svg lucideCircleCheck /></span>
            <span t0TraceTitle>Thought</span>
            <span t0TraceDescription>12s</span>
          </span>
        </button>
        <div t0TraceCollapsiblePanel class="whitespace-pre-wrap">The build log shows install and compile finish in under a minute. Image optimization takes almost four, and it reruns on every deploy because the cache key includes the commit hash.</div>
      </div>
    </div>
  `,
})
export class AiElementsReasoningDurationDemo {}

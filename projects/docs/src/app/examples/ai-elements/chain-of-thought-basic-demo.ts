import { Component } from '@angular/core';
import { LucideCircleCheck } from '@lucide/angular';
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
  selector: 'docs-ai-elements-chain-of-thought-basic-demo',
  imports: [LucideCircleCheck, Trace, TraceCollapsible, TraceCollapsiblePanel, TraceCollapsibleTrigger, TraceIcon, TraceLine, TraceTitle],
  template: `
    <div t0Trace class="max-w-sm">
      <div t0TraceCollapsible defaultOpen>
        <button t0TraceCollapsibleTrigger>
          <span t0TraceLine>
            <span t0TraceIcon><svg lucideCircleCheck /></span>
            <span t0TraceTitle>Researched in 3 steps</span>
          </span>
        </button>
        <div t0TraceCollapsiblePanel keepMounted>
          <div t0Trace>
            <span t0TraceLine>
              <span t0TraceIcon><svg lucideCircleCheck /></span>
              <span t0TraceTitle>Read the build log for dpl_8Kx2</span>
            </span>
            <span t0TraceLine>
              <span t0TraceIcon><svg lucideCircleCheck /></span>
              <span t0TraceTitle>Searched the web for next.js image cache key</span>
            </span>
            <span t0TraceLine>
              <span t0TraceIcon><svg lucideCircleCheck /></span>
              <span t0TraceTitle>Searched the code for cacheKey</span>
            </span>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class AiElementsChainOfThoughtBasicDemo {}

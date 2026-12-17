import { Component } from '@angular/core';
import { LucideCircle, LucideCircleCheck, LucideRoute } from '@lucide/angular';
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
  selector: 'docs-ai-elements-plan-description-demo',
  imports: [
    LucideCircle,
    LucideCircleCheck,
    LucideRoute,
    Trace,
    TraceCollapsible,
    TraceCollapsiblePanel,
    TraceCollapsibleTrigger,
    TraceDescription,
    TraceIcon,
    TraceLine,
    TraceTitle,
  ],
  template: `
    <div t0Trace class="max-w-sm">
      <div t0TraceCollapsible defaultOpen>
        <button t0TraceCollapsibleTrigger>
          <span t0TraceLine>
            <span t0TraceIcon><svg lucideRoute /></span>
            <span t0TraceTitle>Plan: add dark mode</span>
            <span t0TraceDescription>1 of {{ steps.length }} done</span>
          </span>
        </button>
        <div t0TraceCollapsiblePanel [class]="'flex flex-col gap-3'">
          <p>Store the theme in a cookie so the server renders the right one and the page does not flash on load.</p>
          <div t0Trace>
            @for (step of steps; track step; let index = $index) {
              <span t0TraceLine [status]="index > 0 ? 'pending' : undefined">
                <span t0TraceIcon>
                  @if (index === 0) {
                    <svg lucideCircleCheck />
                  } @else {
                    <svg lucideCircle />
                  }
                </span>
                <span t0TraceTitle>{{ step }}</span>
              </span>
            }
          </div>
        </div>
      </div>
    </div>
  `,
})
export class AiElementsPlanDescriptionDemo {
  protected readonly steps = [
    'Add a dark variant to the theme tokens',
    'Read the theme from a cookie on the server',
    'Add a toggle to the settings page',
    'Check contrast on the charts',
  ];
}

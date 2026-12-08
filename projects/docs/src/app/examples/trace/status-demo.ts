import { Component } from '@angular/core';
import { LucideCircle, LucideCircleCheck, LucideCircleExclamationPoint, LucideLoaderCircle } from '@lucide/angular';
import { Trace, TraceIcon, TraceLine, TraceTitle } from '@/components/ui/trace/trace';

@Component({
  selector: 'docs-trace-status-demo',
  imports: [LucideCircle, LucideCircleCheck, LucideCircleExclamationPoint, LucideLoaderCircle, Trace, TraceIcon, TraceLine, TraceTitle],
  template: `
    <div t0Trace class="max-w-sm">
      <span t0TraceLine>
        <span t0TraceIcon><svg lucideCircleCheck /></span>
        <span t0TraceTitle>Ran pnpm install</span>
      </span>
      <span t0TraceLine status="error">
        <span t0TraceIcon><svg lucideCircleExclamationPoint /></span>
        <span t0TraceTitle>Failed to run pnpm lint</span>
      </span>
      <span t0TraceLine status="running">
        <span t0TraceIcon><svg lucideLoaderCircle class="animate-spin" /></span>
        <span t0TraceTitle>Running pnpm build</span>
      </span>
      <span t0TraceLine status="pending">
        <span t0TraceIcon><svg lucideCircle /></span>
        <span t0TraceTitle>Run pnpm test</span>
      </span>
    </div>
  `,
})
export class TraceStatusDemo {}

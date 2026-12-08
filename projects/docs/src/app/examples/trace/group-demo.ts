import { Component } from '@angular/core';
import { LucideFileText, LucideSearch, LucideTerminal } from '@lucide/angular';
import { Trace, TraceIcon, TraceLine, TraceTitle } from '@/components/ui/trace/trace';

@Component({
  selector: 'docs-trace-group-demo',
  imports: [LucideFileText, LucideSearch, LucideTerminal, Trace, TraceIcon, TraceLine, TraceTitle],
  template: `
    <div t0Trace class="max-w-sm">
      <span t0TraceLine>
        <span t0TraceIcon><svg lucideSearch /></span>
        <span t0TraceTitle>Searched for minimumReleaseAge</span>
      </span>
      <span t0TraceLine>
        <span t0TraceIcon><svg lucideFileText /></span>
        <span t0TraceTitle>Read pnpm-workspace.yaml</span>
      </span>
      <span t0TraceLine>
        <span t0TraceIcon><svg lucideTerminal /></span>
        <span t0TraceTitle>Ran pnpm install</span>
      </span>
    </div>
  `,
})
export class TraceGroupDemo {}

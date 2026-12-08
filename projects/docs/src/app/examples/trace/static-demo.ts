import { Component } from '@angular/core';
import { LucideGitBranch } from '@lucide/angular';
import { Trace, TraceIcon, TraceLine, TraceTitle } from '@/components/ui/trace/trace';

@Component({
  selector: 'docs-trace-static-demo',
  imports: [LucideGitBranch, Trace, TraceIcon, TraceLine, TraceTitle],
  template: `
    <div t0Trace class="max-w-sm">
      <span t0TraceLine>
        <span t0TraceIcon><svg lucideGitBranch /></span>
        <span t0TraceTitle>Created branch fix/frozen-lockfile</span>
      </span>
    </div>
  `,
})
export class TraceStaticDemo {}

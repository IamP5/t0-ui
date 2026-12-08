import { Component } from '@angular/core';
import { LucideFilePen, LucideSearch, LucideTerminal } from '@lucide/angular';
import { Trace, TraceDescription, TraceIcon, TraceLine, TraceTitle } from '@/components/ui/trace/trace';

@Component({
  selector: 'docs-trace-description-demo',
  imports: [LucideFilePen, LucideSearch, LucideTerminal, Trace, TraceDescription, TraceIcon, TraceLine, TraceTitle],
  template: `
    <div t0Trace class="max-w-sm">
      <span t0TraceLine>
        <span t0TraceIcon><svg lucideFilePen /></span>
        <span t0TraceTitle>Edited components/settings/notification-preferences-form.tsx</span>
        <span t0TraceDescription class="font-mono">+48 −12</span>
      </span>
      <span t0TraceLine>
        <span t0TraceIcon><svg lucideTerminal /></span>
        <span t0TraceTitle>Ran pnpm test</span>
        <span t0TraceDescription>14s</span>
      </span>
      <span t0TraceLine>
        <span t0TraceIcon><svg lucideSearch /></span>
        <span t0TraceTitle>Searched for useChat</span>
        <span t0TraceDescription>8 results</span>
      </span>
    </div>
  `,
})
export class TraceDescriptionDemo {}

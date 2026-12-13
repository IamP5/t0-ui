import { Component } from '@angular/core';
import { LucideTerminal } from '@lucide/angular';
import { CodeBlock, CodeBlockContent } from '@/components/ui/code-block/code-block';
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
  selector: 'docs-ai-elements-tool-states-demo',
  imports: [CodeBlock, CodeBlockContent, LucideTerminal, Trace, TraceCollapsible, TraceCollapsiblePanel, TraceCollapsibleTrigger, TraceIcon, TraceLine, TraceTitle],
  template: `
    <div t0Trace class="max-w-sm">
      <div t0TraceCollapsible>
        <button t0TraceCollapsibleTrigger>
          <span t0TraceLine>
            <span t0TraceIcon><svg lucideTerminal /></span>
            <span t0TraceTitle>Ran git status --short</span>
          </span>
        </button>
        <div t0TraceCollapsiblePanel>
          <div t0CodeBlock size="sm">
            <pre t0CodeBlockContent wrap class="max-h-64" [code]="status"></pre>
          </div>
        </div>
      </div>
      <div t0TraceCollapsible>
        <button t0TraceCollapsibleTrigger>
          <span t0TraceLine status="error">
            <span t0TraceIcon><svg lucideTerminal /></span>
            <span t0TraceTitle>Failed to run pnpm dev</span>
          </span>
        </button>
        <div t0TraceCollapsiblePanel>
          <div t0CodeBlock size="sm">
            <pre t0CodeBlockContent wrap class="max-h-64" [code]="timeout"></pre>
          </div>
        </div>
      </div>
      <span t0TraceLine>
        <span t0TraceIcon><svg lucideTerminal /></span>
        <span t0TraceTitle>Denied rm -rf dist</span>
      </span>
      <span t0TraceLine status="running">
        <span t0TraceIcon><svg lucideTerminal /></span>
        <span t0TraceTitle>Running pnpm test</span>
      </span>
    </div>
  `,
})
export class AiElementsToolStatesDemo {
  protected readonly status = ' M app/api/chat/route.ts\n M components/chat.tsx';
  protected readonly timeout = 'Command timed out after 120 seconds.';
}

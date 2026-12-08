import { Component } from '@angular/core';
import { LucideTerminal } from '@lucide/angular';
import { CodeBlock, CodeBlockContent } from '@/components/ui/code-block/code-block';
import {
  TraceCollapsible,
  TraceCollapsiblePanel,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from '@/components/ui/trace/trace';

@Component({
  selector: 'docs-trace-collapsible-demo',
  imports: [
    CodeBlock,
    CodeBlockContent,
    LucideTerminal,
    TraceCollapsible,
    TraceCollapsiblePanel,
    TraceCollapsibleTrigger,
    TraceIcon,
    TraceLine,
    TraceTitle,
  ],
  template: `
    <div class="w-full max-w-sm">
      <div t0TraceCollapsible>
        <button t0TraceCollapsibleTrigger>
          <span t0TraceLine>
            <span t0TraceIcon><svg lucideTerminal /></span>
            <span t0TraceTitle>Ran node --version</span>
          </span>
        </button>
        <div t0TraceCollapsiblePanel>
          <div t0CodeBlock size="sm">
            <pre t0CodeBlockContent wrap class="max-h-64" [code]="output"></pre>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class TraceCollapsibleDemo {
  protected readonly output = '$ node --version\nv24.18.0';
}

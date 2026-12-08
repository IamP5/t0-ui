import { Component, signal } from '@angular/core';
import { LucideTerminal } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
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
  selector: 'docs-trace-open-demo',
  imports: [
    Button,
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
    <div class="flex w-full max-w-sm flex-col items-start gap-4">
      <div t0TraceCollapsible defaultOpen>
        <button t0TraceCollapsibleTrigger>
          <span t0TraceLine>
            <span t0TraceIcon><svg lucideTerminal /></span>
            <span t0TraceTitle>Ran node --version</span>
          </span>
        </button>
        <div t0TraceCollapsiblePanel>
          <div t0CodeBlock size="sm">
            <pre t0CodeBlockContent wrap class="max-h-64" [code]="node"></pre>
          </div>
        </div>
      </div>
      <div t0TraceCollapsible [(open)]="open">
        <button t0TraceCollapsibleTrigger>
          <span t0TraceLine>
            <span t0TraceIcon><svg lucideTerminal /></span>
            <span t0TraceTitle>Ran pnpm --version</span>
          </span>
        </button>
        <div t0TraceCollapsiblePanel>
          <div t0CodeBlock size="sm">
            <pre t0CodeBlockContent wrap class="max-h-64" [code]="pnpm"></pre>
          </div>
        </div>
      </div>
      <button t0Button variant="outline" size="sm" (action)="open.set(!open())">
        {{ open() ? 'Hide' : 'Show' }} the pnpm output
      </button>
    </div>
  `,
})
export class TraceOpenDemo {
  protected readonly node = '$ node --version\nv24.18.0';
  protected readonly pnpm = '$ pnpm --version\n10.33.4';
  protected readonly open = signal(false);
}

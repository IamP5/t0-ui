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

const output = `$ node --version
v24.18.0`;

const error = `$ pnpm dev
Error: listen EADDRINUSE: address already in use :::3000
    at Server.setupListenHandle [as _listen2] (node:net:1908:16)`;

@Component({
  selector: 'docs-code-block-trace-demo',
  imports: [
    CodeBlock,
    CodeBlockContent,
    LucideTerminal,
    Trace,
    TraceCollapsible,
    TraceCollapsiblePanel,
    TraceCollapsibleTrigger,
    TraceIcon,
    TraceLine,
    TraceTitle,
  ],
  template: `
    <div class="w-full max-w-md">
      <div t0Trace>
        <div t0TraceCollapsible [defaultOpen]="true">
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
        <div t0TraceCollapsible [defaultOpen]="true">
          <button t0TraceCollapsibleTrigger>
            <span t0TraceLine status="error">
              <span t0TraceIcon><svg lucideTerminal /></span>
              <span t0TraceTitle>Failed to run pnpm dev</span>
            </span>
          </button>
          <div t0TraceCollapsiblePanel>
            <div t0CodeBlock size="sm" variant="destructive">
              <pre t0CodeBlockContent wrap class="max-h-64" [code]="error"></pre>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class CodeBlockTraceDemo {
  protected readonly output = output;
  protected readonly error = error;
}

import { Component } from '@angular/core';
import { LucideCircleX, LucideFileCode, LucideLayers } from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import {
  Trace,
  TraceCollapsible,
  TraceCollapsiblePanel,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from '@/components/ui/trace/trace';

const STACK = [
  "TypeError: Cannot read properties of undefined (reading 'total')",
  '    at formatInvoice (app/lib/billing.ts:42:31)',
  '    at InvoiceRow (app/components/invoice-row.tsx:18:12)',
  '    at renderWithHooks (node_modules/react-dom/cjs/react-dom.development.js:14985:18)',
  '    at beginWork (node_modules/react-dom/cjs/react-dom.development.js:19049:16)',
  '    at performUnitOfWork (node_modules/react-dom/cjs/react-dom.development.js:22776:12)',
  '    at workLoopSync (node_modules/react-dom/cjs/react-dom.development.js:22707:5)',
].join('\n');

function parseFrame(line: string) {
  const match = line.match(/^at (.+) \((.+):(\d+):(\d+)\)$/);

  return {
    line,
    name: match?.[1],
    file: match?.[2],
    lineNumber: match?.[3],
    internal: line.includes('node_modules'),
  };
}

const [error, ...lines] = STACK.split('\n').map((line) => line.trim());
const frames = lines.map(parseFrame);
const appFrames = frames.filter((frame) => !frame.internal);
const internalFrames = frames.filter((frame) => frame.internal);

@Component({
  selector: 'docs-ai-elements-stack-trace-frames-demo',
  imports: [
    ButtonPrimitive,
    LucideCircleX,
    LucideFileCode,
    LucideLayers,
    Trace,
    TraceCollapsible,
    TraceCollapsiblePanel,
    TraceCollapsibleTrigger,
    TraceIcon,
    TraceLine,
    TraceTitle,
  ],
  template: `
    <div t0Trace class="max-w-sm">
      <div t0TraceCollapsible defaultOpen>
        <button t0TraceCollapsibleTrigger>
          <span t0TraceLine status="error">
            <span t0TraceIcon><svg lucideCircleX /></span>
            <span t0TraceTitle>Failed: {{ error }}</span>
          </span>
        </button>
        <div t0TraceCollapsiblePanel keepMounted [class]="'flex flex-col gap-2'">
          <p class="font-mono text-xs text-destructive">{{ error }}</p>
          <div t0Trace>
            @for (frame of appFrames; track frame.line) {
              <a uiButton [href]="'#' + frame.file + ':' + frame.lineNumber">
                <span t0TraceLine>
                  <span t0TraceIcon><svg lucideFileCode /></span>
                  <span t0TraceTitle>{{ frame.name }} in {{ frame.file }}:{{ frame.lineNumber }}</span>
                </span>
              </a>
            }
            <div t0TraceCollapsible>
              <button t0TraceCollapsibleTrigger>
                <span t0TraceLine>
                  <span t0TraceIcon><svg lucideLayers /></span>
                  <span t0TraceTitle>{{ internalFrames.length }} framework frames</span>
                </span>
              </button>
              <div t0TraceCollapsiblePanel>
                <ol class="flex flex-col gap-1 overflow-x-auto rounded-md bg-muted p-3 font-mono text-xs">
                  @for (frame of internalFrames; track frame.line) {
                    <li class="whitespace-nowrap">{{ frame.line }}</li>
                  }
                </ol>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class AiElementsStackTraceFramesDemo {
  protected readonly error = error;
  protected readonly appFrames = appFrames;
  protected readonly internalFrames = internalFrames;
}

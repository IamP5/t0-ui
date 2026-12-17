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

const LINT_OUTPUT = `> acme-chat@0.1.0 lint
> eslint .

app/api/chat/route.ts
  14:7  error  'model' is assigned a value but never used  no-unused-vars

components/chat.tsx
  42:5  error  React Hook useEffect has a missing dependency: 'messages'  react-hooks/exhaustive-deps

✖ 2 problems (2 errors, 0 warnings)

 ELIFECYCLE  Command failed with exit code 1.`;

@Component({
  selector: 'docs-ai-elements-terminal-error-demo',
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
    <div t0Trace class="max-w-sm">
      <span t0TraceLine>
        <span t0TraceIcon><svg lucideTerminal /></span>
        <span t0TraceTitle>Ran pnpm install</span>
      </span>
      <div t0TraceCollapsible defaultOpen>
        <button t0TraceCollapsibleTrigger>
          <span t0TraceLine status="error">
            <span t0TraceIcon><svg lucideTerminal /></span>
            <span t0TraceTitle>pnpm lint exited with code 1</span>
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
export class AiElementsTerminalErrorDemo {
  protected readonly output = LINT_OUTPUT;
}

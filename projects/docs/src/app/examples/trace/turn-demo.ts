import { Component } from '@angular/core';
import { LucideBrain, LucideChevronRight, LucideFileText, LucideTerminal } from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { CodeBlock, CodeBlockContent } from '@/components/ui/code-block/code-block';
import {
  Trace,
  TraceCollapsible,
  TraceCollapsiblePanel,
  TraceCollapsibleTrigger,
  TraceDescription,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from '@/components/ui/trace/trace';

@Component({
  selector: 'docs-trace-turn-demo',
  imports: [
    ButtonPrimitive,
    CodeBlock,
    CodeBlockContent,
    LucideBrain,
    LucideChevronRight,
    LucideFileText,
    LucideTerminal,
    Trace,
    TraceCollapsible,
    TraceCollapsiblePanel,
    TraceCollapsibleTrigger,
    TraceDescription,
    TraceIcon,
    TraceLine,
    TraceTitle,
  ],
  template: `
    <div class="w-full max-w-sm">
      <div t0TraceCollapsible defaultOpen>
        <button t0TraceCollapsibleTrigger>
          <span t0TraceLine status="error">
            <span t0TraceTitle>Worked for 2m 4s, 1 command failed</span>
          </span>
        </button>
        <div t0TraceCollapsiblePanel keepMounted [class]="'flex flex-col gap-2'">
          <div t0Trace>
            <div t0TraceCollapsible>
              <button t0TraceCollapsibleTrigger>
                <span t0TraceLine>
                  <span t0TraceIcon><svg lucideBrain /></span>
                  <span t0TraceTitle>Thought</span>
                  <span t0TraceDescription>12s</span>
                </span>
              </button>
              <div t0TraceCollapsiblePanel class="whitespace-pre-wrap">{{ thought }}</div>
            </div>
            <div t0TraceCollapsible defaultOpen>
              <button t0TraceCollapsibleTrigger>
                <span t0TraceLine status="error">
                  <span t0TraceIcon><svg lucideTerminal /></span>
                  <span t0TraceTitle>Ran 2 commands, 1 failed</span>
                </span>
              </button>
              <div t0TraceCollapsiblePanel keepMounted>
                <div t0Trace>
                  <span t0TraceLine>
                    <span t0TraceIcon><svg lucideTerminal /></span>
                    <span t0TraceTitle>Ran node --version</span>
                  </span>
                  <div t0TraceCollapsible>
                    <button t0TraceCollapsibleTrigger>
                      <span t0TraceLine status="error">
                        <span t0TraceIcon><svg lucideTerminal /></span>
                        <span t0TraceTitle>Failed to run pnpm --version</span>
                      </span>
                    </button>
                    <div t0TraceCollapsiblePanel>
                      <div t0CodeBlock size="sm" variant="destructive">
                        <pre t0CodeBlockContent wrap class="max-h-64" code="command not found: pnpm"></pre>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <p>Node is installed and pnpm is not. Reading the docs config.</p>
          <div t0Trace>
            <a uiButton href="#turn">
              <span t0TraceLine>
                <span t0TraceIcon><svg lucideFileText /></span>
                <span t0TraceTitle>Read apps/v4/lib/docs.ts</span>
                <span t0TraceIcon><svg lucideChevronRight /></span>
              </span>
            </a>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class TraceTurnDemo {
  protected readonly thought = 'I should check which package managers are installed before I scaffold anything.';
}

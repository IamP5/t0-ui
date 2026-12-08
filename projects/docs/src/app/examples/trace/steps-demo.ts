import { Component } from '@angular/core';
import { LucideChevronRight, LucideFileText, LucideSearch } from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
import { Badge } from '@/components/ui/badge/badge';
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
  selector: 'docs-trace-steps-demo',
  imports: [
    Badge,
    ButtonPrimitive,
    CodeBlock,
    CodeBlockContent,
    LucideChevronRight,
    LucideFileText,
    LucideSearch,
    Trace,
    TraceCollapsible,
    TraceCollapsiblePanel,
    TraceCollapsibleTrigger,
    TraceIcon,
    TraceLine,
    TraceTitle,
  ],
  template: `
    <div class="w-full max-w-sm">
      <div t0TraceCollapsible defaultOpen>
        <button t0TraceCollapsibleTrigger>
          <span t0TraceLine status="running">
            <span t0TraceTitle>Looking into the slow deploy</span>
          </span>
        </button>
        <div t0TraceCollapsiblePanel keepMounted>
          <div t0Trace>
            <div t0TraceCollapsible>
              <button t0TraceCollapsibleTrigger>
                <span t0TraceLine>
                  <span t0TraceIcon><svg lucideSearch /></span>
                  <span t0TraceTitle>Searched for the checkout build log</span>
                </span>
              </button>
              <div t0TraceCollapsiblePanel [class]="'flex flex-wrap gap-1.5'">
                <span t0Badge variant="secondary">vercel.com</span>
                <span t0Badge variant="secondary">github.com</span>
              </div>
            </div>
            <a uiButton href="#steps">
              <span t0TraceLine>
                <span t0TraceIcon><svg lucideFileText /></span>
                <span t0TraceTitle>Read the last twelve deploys</span>
                <span t0TraceIcon><svg lucideChevronRight /></span>
              </span>
            </a>
            <div t0TraceCollapsible>
              <button t0TraceCollapsibleTrigger>
                <span t0TraceLine status="running">
                  <span t0TraceIcon><svg lucideSearch /></span>
                  <span t0TraceTitle>Searching for the cache key</span>
                </span>
              </button>
              <div t0TraceCollapsiblePanel>
                <div t0CodeBlock size="sm">
                  <pre t0CodeBlockContent wrap class="max-h-64" code="cache key image optimization"></pre>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class TraceStepsDemo {}

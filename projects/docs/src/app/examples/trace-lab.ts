import { Component, signal } from '@angular/core';
import {
  LucideArrowUpRight,
  LucideCircleCheck,
  LucideCircleDashed,
  LucideCircleExclamationPoint,
  LucideGlobe,
  LucideLoaderCircle,
} from '@lucide/angular';
import { Button as ButtonPrimitive } from '@ui-sdk/angular/button';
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
  selector: 'docs-trace-lab',
  imports: [
    ButtonPrimitive,
    LucideArrowUpRight,
    LucideCircleCheck,
    LucideCircleDashed,
    LucideCircleExclamationPoint,
    LucideGlobe,
    LucideLoaderCircle,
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
    <div class="flex w-full max-w-sm flex-col gap-8">
      <div t0Trace>
        <span t0TraceLine>
          <span t0TraceIcon><svg lucideCircleCheck /></span>
          <span t0TraceTitle>No status: read package.json</span>
          <span t0TraceDescription>1.2s</span>
        </span>
        <span t0TraceLine status="running">
          <span t0TraceIcon><svg lucideLoaderCircle class="animate-spin" /></span>
          <span t0TraceTitle>Running: pnpm install</span>
          <span t0TraceDescription>4s</span>
        </span>
        <span t0TraceLine status="error">
          <span t0TraceIcon><svg lucideCircleExclamationPoint /></span>
          <span t0TraceTitle>Error: pnpm test</span>
          <span t0TraceDescription>exit 1</span>
        </span>
        <span t0TraceLine status="pending">
          <span t0TraceIcon><svg lucideCircleDashed /></span>
          <span t0TraceTitle>Pending: pnpm build</span>
        </span>
        <span t0TraceLine>
          <span t0TraceTitle>A title with no icon</span>
        </span>
        <span t0TraceLine>
          <span t0TraceIcon><svg lucideCircleCheck class="size-3" /></span>
          <span t0TraceTitle>
            A sized icon and a long title that is cut with an ellipsis when the trace is narrower than the text
          </span>
          <span t0TraceDescription>12 files</span>
        </span>
      </div>

      <div t0Trace>
        <a uiButton href="/components/trace">
          <span t0TraceLine>
            <span t0TraceIcon><svg lucideGlobe /></span>
            <span t0TraceTitle>Open the trace page link</span>
            <span t0TraceIcon><svg lucideArrowUpRight /></span>
          </span>
        </a>
        <a uiButton href="/components/trace">
          <span t0TraceLine status="error">
            <span t0TraceIcon><svg lucideCircleExclamationPoint /></span>
            <span t0TraceTitle>Open the failed step link</span>
          </span>
        </a>
        <button uiButton (action)="presses.set(presses() + 1)">
          <span t0TraceLine>
            <span t0TraceIcon><svg lucideCircleCheck /></span>
            <span t0TraceTitle>Count a press on this line</span>
            <span t0TraceDescription>{{ presses() }}</span>
          </span>
        </button>
      </div>

      <div t0Trace>
        <div t0TraceCollapsible>
          <button t0TraceCollapsibleTrigger>
            <span t0TraceLine>
              <span t0TraceIcon><svg lucideCircleCheck /></span>
              <span t0TraceTitle>Starts closed</span>
            </span>
          </button>
          <div t0TraceCollapsiblePanel>The panel shows after a press on the line.</div>
        </div>
        <div t0TraceCollapsible defaultOpen>
          <button t0TraceCollapsibleTrigger>
            <span t0TraceLine status="running">
              <span t0TraceIcon><svg lucideLoaderCircle class="animate-spin" /></span>
              <span t0TraceTitle>Starts open and running</span>
            </span>
          </button>
          <div t0TraceCollapsiblePanel class="whitespace-pre-wrap">{{ 'A user class\\nkeeps these line breaks.' }}</div>
        </div>
        <div t0TraceCollapsible defaultOpen>
          <button t0TraceCollapsibleTrigger>
            <span t0TraceLine status="error">
              <span t0TraceIcon><svg lucideCircleExclamationPoint /></span>
              <span t0TraceTitle>Failed step, open</span>
            </span>
          </button>
          <div t0TraceCollapsiblePanel>The whole trigger turns the destructive color.</div>
        </div>
        <div t0TraceCollapsible disabled>
          <button t0TraceCollapsibleTrigger>
            <span t0TraceLine status="pending">
              <span t0TraceIcon><svg lucideCircleDashed /></span>
              <span t0TraceTitle>Disabled and pending</span>
            </span>
          </button>
          <div t0TraceCollapsiblePanel>A disabled collapsible does not open.</div>
        </div>
        <div t0TraceCollapsible [(open)]="open">
          <button t0TraceCollapsibleTrigger>
            <span t0TraceLine>
              <span t0TraceIcon><svg lucideCircleCheck /></span>
              <span t0TraceTitle>Bound to a signal: {{ open() ? 'open' : 'closed' }}</span>
            </span>
          </button>
          <div t0TraceCollapsiblePanel keepMounted>This panel stays in the page while it is closed.</div>
        </div>
        <div t0TraceCollapsible>
          <button t0TraceCollapsibleTrigger>
            <span t0TraceLine>
              <span t0TraceIcon><svg lucideCircleCheck /></span>
              <span t0TraceTitle>Found by find in page</span>
            </span>
          </button>
          <div t0TraceCollapsiblePanel hiddenUntilFound>Search the page for cardamom to open this panel.</div>
        </div>
        <div t0TraceCollapsible defaultOpen>
          <button t0TraceCollapsibleTrigger>
            <span t0TraceLine>
              <span t0TraceIcon><svg lucideGlobe /></span>
              <span t0TraceTitle>Used 2 nested sources</span>
            </span>
          </button>
          <div t0TraceCollapsiblePanel>
            <div t0Trace>
              <a uiButton href="/components/collapsible">
                <span t0TraceLine>
                  <span t0TraceIcon><svg lucideGlobe /></span>
                  <span t0TraceTitle>Collapsible docs</span>
                </span>
              </a>
              <a uiButton href="/components/marker">
                <span t0TraceLine>
                  <span t0TraceIcon><svg lucideGlobe /></span>
                  <span t0TraceTitle>Marker docs</span>
                </span>
              </a>
            </div>
          </div>
        </div>
      </div>

      <div t0Trace stagger>
        <span t0TraceLine>
          <span t0TraceIcon><svg lucideCircleCheck /></span>
          <span t0TraceTitle>Stagger: the first row</span>
        </span>
        <span t0TraceLine status="running">
          <span t0TraceIcon pulse><svg lucideCircleDashed /></span>
          <span t0TraceTitle>Pulse on a running row</span>
        </span>
        <span t0TraceLine>
          <span t0TraceIcon pulse><svg lucideCircleCheck /></span>
          <span t0TraceTitle>No pulse on a row that is done</span>
        </span>
        <span t0TraceLine status="pending">
          <span t0TraceIcon pulse><svg lucideCircleDashed /></span>
          <span t0TraceTitle>No pulse on a pending row</span>
        </span>
      </div>

      <div t0Trace class="gap-4">
        <span t0TraceLine class="text-foreground">
          <span t0TraceIcon class="size-5"><svg lucideCircleCheck /></span>
          <span t0TraceTitle class="font-medium">User classes on every part</span>
          <span t0TraceDescription class="text-muted-foreground">now</span>
        </span>
      </div>
    </div>
  `,
})
export class TraceLab {
  protected readonly presses = signal(0);
  protected readonly open = signal(false);
}

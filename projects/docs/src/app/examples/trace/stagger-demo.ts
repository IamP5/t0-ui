import { Component, computed, signal } from '@angular/core';
import { LucideCircleCheck, LucideCircleDot } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import {
  Trace,
  TraceCollapsible,
  TraceCollapsiblePanel,
  TraceCollapsibleTrigger,
  TraceIcon,
  TraceLine,
  TraceTitle,
} from '@/components/ui/trace/trace';

const STEPS = [
  { running: 'Searching for the redirect', done: 'Searched for the redirect' },
  { running: 'Reading lib/auth/redirect.ts', done: 'Read lib/auth/redirect.ts' },
  { running: 'Editing app/login/page.tsx', done: 'Edited app/login/page.tsx' },
  { running: 'Running pnpm test', done: 'Ran pnpm test' },
  { running: 'Committing the change', done: 'Committed the change' },
];
const START = 2;

@Component({
  selector: 'docs-trace-stagger-demo',
  imports: [
    Button,
    LucideCircleCheck,
    LucideCircleDot,
    Trace,
    TraceCollapsible,
    TraceCollapsiblePanel,
    TraceCollapsibleTrigger,
    TraceIcon,
    TraceLine,
    TraceTitle,
  ],
  template: `
    <div class="flex min-h-72 w-full max-w-sm flex-col gap-4 py-6">
      <div t0TraceCollapsible [open]="open()" (openChange)="open.set($event)">
        <button t0TraceCollapsibleTrigger>
          <span t0TraceLine [status]="finished() ? undefined : 'running'">
            <span t0TraceTitle>{{ finished() ? 'Fixed the login redirect' : 'Fixing the login redirect' }}</span>
          </span>
        </button>
        <div t0TraceCollapsiblePanel>
          <div t0Trace stagger>
            @for (step of steps(); track $index) {
              <!-- For a browser without sibling-index(). -->
              <span t0TraceLine [status]="$index === current() ? 'running' : undefined" [style.--motion-index]="$index">
                <span t0TraceIcon pulse>
                  @if ($index === current()) {
                    <svg lucideCircleDot />
                  } @else {
                    <svg lucideCircleCheck />
                  }
                </span>
                <span t0TraceTitle>{{ $index === current() ? step.running : step.done }}</span>
              </span>
            }
          </div>
        </div>
      </div>
      <button t0Button variant="outline" size="sm" class="mt-auto self-start" (action)="next()">
        {{ !open() ? 'Show the steps' : finished() ? 'Start again' : 'Next step' }}
      </button>
    </div>
  `,
})
export class TraceStaggerDemo {
  protected readonly open = signal(false);
  protected readonly current = signal(START);
  protected readonly finished = computed(() => this.current() === STEPS.length);
  protected readonly steps = computed(() => STEPS.slice(0, this.current() + 1));

  // The steps are in the panel, so the button opens it first.
  protected next(): void {
    if (!this.open()) return this.open.set(true);
    this.current.update((current) => (current === STEPS.length ? START : current + 1));
  }
}

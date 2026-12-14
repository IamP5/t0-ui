import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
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
  selector: 'app-root',
  imports: [Trace, TraceCollapsible, TraceCollapsiblePanel, TraceCollapsibleTrigger, TraceIcon, TraceLine, TraceTitle],
  template: `
    <div class="w-96 p-10">
      <div t0TraceCollapsible [open]="open()" (openChange)="open.set($event)">
        <button t0TraceCollapsibleTrigger><span t0TraceLine><span t0TraceTitle>Steps</span></span></button>
        <div t0TraceCollapsiblePanel>
          <div t0Trace [stagger]="stagger()">
            @for (row of rows(); track row) {
              <span t0TraceLine [id]="row" [status]="row === running() ? 'running' : undefined" [style.--motion-index]="$index">
                <span t0TraceIcon [id]="row + '-icon'" [pulse]="pulse()">*</span>
                <span t0TraceTitle>{{ row }}</span>
              </span>
            }
          </div>
        </div>
      </div>
    </div>
  `,
})
export class App {
  readonly open = signal(false);
  readonly stagger = signal(true);
  readonly pulse = signal(true);
  readonly rows = signal(['one', 'two', 'three']);
  readonly running = signal('three');

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });

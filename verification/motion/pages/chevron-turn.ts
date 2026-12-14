import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import {
  TraceCollapsible,
  TraceCollapsiblePanel,
  TraceCollapsibleTrigger,
  TraceLine,
  TraceTitle,
} from '@/components/ui/trace/trace';

import { SidebarHighlightDemo } from '../../../projects/docs/src/app/examples/sidebar/highlight-demo';

@Component({
  selector: 'app-root',
  imports: [
    TraceCollapsible,
    TraceCollapsiblePanel,
    TraceCollapsibleTrigger,
    TraceLine,
    TraceTitle,
    SidebarHighlightDemo,
  ],
  template: `
    <div class="flex w-[48rem] flex-col gap-6 p-10">
      <div id="trace" t0TraceCollapsible>
        <button t0TraceCollapsibleTrigger>
          <span t0TraceLine><span t0TraceTitle>Steps</span></span>
        </button>
        <div t0TraceCollapsiblePanel><p>Detail</p></div>
      </div>
      <div id="sidebar"><docs-sidebar-highlight-demo /></div>
    </div>
  `,
})
export class App {
  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });

import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@/components/ui/collapsible/collapsible';

@Component({
  selector: 'app-root',
  imports: [Collapsible, CollapsiblePanel, CollapsibleTrigger],
  template: `
    <div t0Collapsible class="w-80">
      <button t0CollapsibleTrigger id="moves">Animated</button>
      <div t0CollapsiblePanel id="moving" class="motion-collapse"><p class="pt-2">Two lines of text that are long enough to wrap in a box this wide.</p></div>
    </div>
    <div t0Collapsible class="w-80">
      <button t0CollapsibleTrigger id="jumps">Plain</button>
      <div t0CollapsiblePanel id="plain"><p class="pt-2">Text.</p></div>
    </div>
  `,
})
export class App {
  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });

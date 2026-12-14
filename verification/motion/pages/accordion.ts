import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger } from '@/components/ui/accordion/accordion';

@Component({
  selector: 'app-root',
  imports: [Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger],
  template: `
    <div t0Accordion [(value)]="open" aria-label="Orders" class="w-80">
      @for (item of ['a', 'b']; track item) {
        <div t0AccordionItem [value]="item">
          <h3 t0AccordionHeader><button t0AccordionTrigger [id]="'trigger-' + item">Item {{ item }}</button></h3>
          <div t0AccordionPanel [id]="'panel-' + item"><p>One line of text.</p><p>And another line of text.</p></div>
        </div>
      }
    </div>
  `,
})
export class App {
  readonly open = signal<string[]>(['a']);

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });

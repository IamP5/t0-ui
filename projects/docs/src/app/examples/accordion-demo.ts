import { Component } from '@angular/core';
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from '@/components/ui/accordion/accordion';

@Component({
  selector: 'docs-accordion-demo',
  imports: [Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger],
  template: `
    <div t0Accordion aria-label="Questions" [defaultValue]="['shipping']" class="w-full max-w-md">
      <div t0AccordionItem value="shipping">
        <h3 t0AccordionHeader>
          <button t0AccordionTrigger>What are your shipping options?</button>
        </h3>
        <div t0AccordionPanel>Standard, express and overnight. Every order ships with tracking.</div>
      </div>
      <div t0AccordionItem value="returns">
        <h3 t0AccordionHeader>
          <button t0AccordionTrigger>What is your return policy?</button>
        </h3>
        <div t0AccordionPanel>Return any unused item within 30 days for a full refund.</div>
      </div>
      <div t0AccordionItem value="support">
        <h3 t0AccordionHeader>
          <button t0AccordionTrigger>How can I reach support?</button>
        </h3>
        <div t0AccordionPanel>Write to us by email or chat. We answer within a day.</div>
      </div>
    </div>
  `,
})
export class AccordionDemo {}

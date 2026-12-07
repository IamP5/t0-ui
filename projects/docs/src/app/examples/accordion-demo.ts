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
    <div t0Accordion aria-label="Questions" [defaultValue]="['shipping']" class="max-w-lg">
      <div t0AccordionItem value="shipping">
        <h3 t0AccordionHeader>
          <button t0AccordionTrigger>What are your shipping options?</button>
        </h3>
        <div t0AccordionPanel>
          We offer standard (5-7 days), express (2-3 days), and overnight shipping. Free shipping on international orders.
        </div>
      </div>
      <div t0AccordionItem value="returns">
        <h3 t0AccordionHeader>
          <button t0AccordionTrigger>What is your return policy?</button>
        </h3>
        <div t0AccordionPanel>
          Returns accepted within 30 days. Items must be unused and in original packaging. Refunds processed within 5-7 business days.
        </div>
      </div>
      <div t0AccordionItem value="support">
        <h3 t0AccordionHeader>
          <button t0AccordionTrigger>How can I contact customer support?</button>
        </h3>
        <div t0AccordionPanel>
          Reach us via email, live chat, or phone. We respond within 24 hours during business days.
        </div>
      </div>
    </div>
  `,
})
export class AccordionDemo {}

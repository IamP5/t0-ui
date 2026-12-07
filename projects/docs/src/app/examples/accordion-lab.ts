import { Component } from '@angular/core';
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from '@/components/ui/accordion/accordion';

@Component({
  selector: 'docs-accordion-lab',
  imports: [Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger],
  template: `
    <div class="flex flex-col gap-8">
      <div t0Accordion aria-label="One at a time" [defaultValue]="['shipping']" class="max-w-lg">
        @for (item of faq; track item.value) {
          <div t0AccordionItem [value]="item.value">
            <h3 t0AccordionHeader>
              <button t0AccordionTrigger>{{ item.question }}</button>
            </h3>
            <div t0AccordionPanel>
              <p>{{ item.answer }}</p>
            </div>
          </div>
        }
      </div>
      <div t0Accordion aria-label="Several open" multiple [defaultValue]="['shipping', 'returns']" class="max-w-lg">
        @for (item of faq; track item.value) {
          <div t0AccordionItem [value]="item.value" [disabled]="item.value === 'support'">
            <h3 t0AccordionHeader>
              <button t0AccordionTrigger>{{ item.question }}</button>
            </h3>
            <div t0AccordionPanel>
              <p>{{ item.answer }}</p>
            </div>
          </div>
        }
      </div>
      <div t0Accordion aria-label="Always one open" [collapsible]="false" [defaultValue]="['shipping']" class="max-w-lg">
        @for (item of faq; track item.value) {
          <div t0AccordionItem [value]="item.value">
            <h3 t0AccordionHeader>
              <button t0AccordionTrigger>{{ item.question }}</button>
            </h3>
            <div t0AccordionPanel>
              <p>{{ item.answer }}</p>
            </div>
          </div>
        }
      </div>
      <div t0Accordion aria-label="Disabled" disabled keepMounted [defaultValue]="['shipping']" class="max-w-lg">
        @for (item of faq; track item.value) {
          <div t0AccordionItem [value]="item.value">
            <h3 t0AccordionHeader>
              <button t0AccordionTrigger>{{ item.question }}</button>
            </h3>
            <div t0AccordionPanel>
              <p>{{ item.answer }}</p>
            </div>
          </div>
        }
      </div>
    </div>
  `,
})
export class AccordionLab {
  protected readonly faq = [
    {
      value: 'shipping',
      question: 'What are your shipping options?',
      answer: 'Standard, express and overnight. Every order ships with tracking.',
    },
    {
      value: 'returns',
      question: 'What is your return policy?',
      answer: 'Return any unused item within 30 days for a full refund.',
    },
    {
      value: 'support',
      question: 'How can I reach support?',
      answer: 'Write to us by email or chat. We answer within a day.',
    },
  ];
}

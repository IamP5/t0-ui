import { Component } from '@angular/core';
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from '@/components/ui/accordion/accordion';

const items = [
  {
    value: 'item-1',
    trigger: 'How do I reset my password?',
    content:
      "Click on 'Forgot Password' on the login page, enter your email address, and we'll send you a link to reset your password. The link will expire in 24 hours.",
  },
  {
    value: 'item-2',
    trigger: 'Can I change my subscription plan?',
    content:
      'Yes, you can upgrade or downgrade your plan at any time from your account settings. Changes will be reflected in your next billing cycle.',
  },
  {
    value: 'item-3',
    trigger: 'What payment methods do you accept?',
    content:
      'We accept all major credit cards, PayPal, and bank transfers. All payments are processed securely through our payment partners.',
  },
];

@Component({
  selector: 'docs-accordion-basic-demo',
  imports: [Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger],
  template: `
    <div t0Accordion aria-label="Account questions" [defaultValue]="['item-1']" class="max-w-lg">
      @for (item of items; track item.value) {
        <div t0AccordionItem [value]="item.value">
          <h3 t0AccordionHeader>
            <button t0AccordionTrigger>{{ item.trigger }}</button>
          </h3>
          <div t0AccordionPanel>{{ item.content }}</div>
        </div>
      }
    </div>
  `,
})
export class AccordionBasicDemo {
  protected readonly items = items;
}

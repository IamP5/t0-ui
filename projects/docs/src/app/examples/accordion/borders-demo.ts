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
    value: 'billing',
    trigger: 'How does billing work?',
    content:
      'We offer monthly and annual subscription plans. Billing is charged at the beginning of each cycle, and you can cancel anytime. All plans include automatic backups, 24/7 support, and unlimited team members.',
  },
  {
    value: 'security',
    trigger: 'Is my data secure?',
    content:
      'Yes. We use end-to-end encryption, SOC 2 Type II compliance, and regular third-party security audits. All data is encrypted at rest and in transit using industry-standard protocols.',
  },
  {
    value: 'integration',
    trigger: 'What integrations do you support?',
    content:
      'We integrate with 500+ popular tools including Slack, Zapier, Salesforce, HubSpot, and more. You can also build custom integrations using our REST API and webhooks.',
  },
];

@Component({
  selector: 'docs-accordion-borders-demo',
  imports: [Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger],
  template: `
    <div t0Accordion aria-label="Product questions" class="max-w-lg rounded-lg border" [defaultValue]="['billing']">
      @for (item of items; track item.value) {
        <div t0AccordionItem [value]="item.value" class="border-b px-4 last:border-b-0">
          <h3 t0AccordionHeader>
            <button t0AccordionTrigger>{{ item.trigger }}</button>
          </h3>
          <div t0AccordionPanel>{{ item.content }}</div>
        </div>
      }
    </div>
  `,
})
export class AccordionBordersDemo {
  protected readonly items = items;
}

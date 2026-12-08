import { Component } from '@angular/core';
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from '@/components/ui/accordion/accordion';

@Component({
  selector: 'docs-accordion-disabled-demo',
  imports: [Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger],
  template: `
    <div t0Accordion aria-label="Account" class="w-full">
      <div t0AccordionItem value="item-1">
        <h3 t0AccordionHeader>
          <button t0AccordionTrigger>Can I access my account history?</button>
        </h3>
        <div t0AccordionPanel>
          Yes, you can view your complete account history including all transactions, plan changes, and support tickets in
          the Account History section of your dashboard.
        </div>
      </div>
      <div t0AccordionItem value="item-2" disabled>
        <h3 t0AccordionHeader>
          <button t0AccordionTrigger>Premium feature information</button>
        </h3>
        <div t0AccordionPanel>
          This section contains information about premium features. Upgrade your plan to access this content.
        </div>
      </div>
      <div t0AccordionItem value="item-3">
        <h3 t0AccordionHeader>
          <button t0AccordionTrigger>How do I update my email address?</button>
        </h3>
        <div t0AccordionPanel>
          You can update your email address in your account settings. You'll receive a verification email at your new
          address to confirm the change.
        </div>
      </div>
    </div>
  `,
})
export class AccordionDisabledDemo {}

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
    value: 'notifications',
    trigger: 'Notification Settings',
    content:
      'Manage how you receive notifications. You can enable email alerts for updates or push notifications for mobile devices.',
  },
  {
    value: 'privacy',
    trigger: 'Privacy & Security',
    content:
      'Control your privacy settings and security preferences. Enable two-factor authentication, manage connected devices, review active sessions, and configure data sharing preferences. You can also download your data or delete your account.',
  },
  {
    value: 'billing',
    trigger: 'Billing & Subscription',
    content:
      'View your current plan, payment history, and upcoming invoices. Update your payment method, change your subscription tier, or cancel your subscription.',
  },
];

@Component({
  selector: 'docs-accordion-multiple-demo',
  imports: [Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger],
  template: `
    <div t0Accordion aria-label="Settings" multiple class="max-w-lg" [defaultValue]="['notifications']">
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
export class AccordionMultipleDemo {
  protected readonly items = items;
}

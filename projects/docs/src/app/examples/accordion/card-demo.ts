import { Component } from '@angular/core';
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from '@/components/ui/accordion/accordion';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';

const items = [
  {
    value: 'plans',
    trigger: 'What subscription plans do you offer?',
    content:
      'We offer three subscription tiers: Starter ($9/month), Professional ($29/month), and Enterprise ($99/month). Each plan includes increasing storage limits, API access, priority support, and team collaboration features.',
  },
  {
    value: 'billing',
    trigger: 'How does billing work?',
    content:
      "Billing occurs automatically at the start of each billing cycle. We accept all major credit cards, PayPal, and ACH transfers for enterprise customers. You'll receive an invoice via email after each payment.",
  },
  {
    value: 'cancel',
    trigger: 'How do I cancel my subscription?',
    content:
      'You can cancel your subscription anytime from your account settings. There are no cancellation fees or penalties. Your access will continue until the end of your current billing period.',
  },
];

@Component({
  selector: 'docs-accordion-card-demo',
  imports: [
    Accordion,
    AccordionHeader,
    AccordionItem,
    AccordionPanel,
    AccordionTrigger,
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
  ],
  template: `
    <div t0Card class="w-full max-w-sm">
      <div t0CardHeader>
        <div t0CardTitle>Subscription & Billing</div>
        <div t0CardDescription>Common questions about your account, plans, payments and cancellations.</div>
      </div>
      <div t0CardContent>
        <div t0Accordion aria-label="Subscription questions" [defaultValue]="['plans']">
          @for (item of items; track item.value) {
            <div t0AccordionItem [value]="item.value">
              <h3 t0AccordionHeader>
                <button t0AccordionTrigger>{{ item.trigger }}</button>
              </h3>
              <div t0AccordionPanel>{{ item.content }}</div>
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class AccordionCardDemo {
  protected readonly items = items;
}

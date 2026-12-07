import { Component } from '@angular/core';
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from '@/components/ui/accordion/accordion';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardFooter } from '@/components/ui/card/card';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/ui/tabs/tabs';

const GENERAL_QUESTIONS = [
  {
    q: 'How secure is my financial data with Ledger?',
    a: 'We use bank-level AES-256 encryption, SOC 2 Type II certified infrastructure, and never store your credentials. All connections use read-only access tokens. We are a SEC registered investment advisor.',
  },
  {
    q: 'How do I connect my bank or investment accounts?',
    a: 'Go to Settings > Linked Accounts and search for your institution. We support over 12,000 banks and brokerages via Plaid and MX.',
  },
  {
    q: 'Can I export my data for tax purposes?',
    a: 'Yes. Navigate to Reports > Tax Export to download a CSV or PDF summary of your transactions, dividends, and capital gains for any tax year.',
  },
];

const BILLING_QUESTIONS = [
  {
    q: 'What is the difference between Basic and Pro pricing tiers?',
    a: 'Basic includes budgeting, goal tracking, and up to 3 linked accounts. Pro adds unlimited accounts, dividend tracking, portfolio analysis, and priority support.',
  },
  {
    q: 'How do I cancel my subscription?',
    a: 'Go to Settings > Billing > Manage Plan and click Cancel. Your access continues until the end of your current billing period.',
  },
  {
    q: 'Do you offer a free trial?',
    a: 'Yes. All new accounts start with a 14-day Pro trial. No credit card required.',
  },
];

const GOALS_QUESTIONS = [
  {
    q: 'How do I set up a custom financial goal?',
    a: "Click New Goal from the Savings Targets card. Choose a category, set a target amount and date, and we'll calculate the monthly contribution needed.",
  },
  {
    q: 'Can I track multiple goals at once?',
    a: 'Yes. Pro accounts can track unlimited goals. Basic accounts support up to 3 active goals.',
  },
  {
    q: 'How are monthly contributions calculated?',
    a: 'We divide the remaining amount by the number of months until your target date, adjusted for your current savings rate and any auto-transfer schedules.',
  },
];

const TOPICS = [
  { value: 'general', label: 'General', questions: GENERAL_QUESTIONS },
  { value: 'billing', label: 'Billing', questions: BILLING_QUESTIONS },
  { value: 'goals', label: 'Goals', questions: GOALS_QUESTIONS },
];

@Component({
  selector: 't0-faq',
  imports: [
    Accordion,
    AccordionHeader,
    AccordionItem,
    AccordionPanel,
    AccordionTrigger,
    Button,
    Card,
    CardContent,
    CardFooter,
    Tabs,
    TabsList,
    TabsPanel,
    TabsTab,
  ],
  template: `
    <div t0Card>
      <div t0CardContent>
        <div t0Tabs defaultValue="general">
          <div t0TabsList aria-label="Question topic" class="w-full">
            @for (topic of topics; track topic.value) {
              <button t0TabsTab [value]="topic.value" class="flex-1">{{ topic.label }}</button>
            }
          </div>
          @for (topic of topics; track topic.value) {
            <div t0TabsPanel [value]="topic.value">
              <div t0Accordion [attr.aria-label]="topic.label + ' questions'" [defaultValue]="['0']">
                @for (item of topic.questions; track item.q; let index = $index) {
                  <div t0AccordionItem [value]="'' + index">
                    <h3 t0AccordionHeader>
                      <button t0AccordionTrigger>{{ item.q }}</button>
                    </h3>
                    <div t0AccordionPanel>{{ item.a }}</div>
                  </div>
                }
              </div>
            </div>
          }
        </div>
      </div>
      <div t0CardFooter>
        <button t0Button variant="outline" class="w-full">Contact Support</button>
        <button t0Button variant="link" class="w-full">Learn More</button>
      </div>
    </div>
  `,
})
export class Faq {
  protected readonly topics = TOPICS;
}

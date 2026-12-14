import { Component } from '@angular/core';
import { Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger } from '@/components/ui/accordion/accordion';
import { Button } from '@/components/ui/button/button';

@Component({
  selector: 't0-faq-01',
  imports: [Accordion, AccordionHeader, AccordionItem, AccordionPanel, AccordionTrigger, Button],
  host: { class: 'block w-full px-6 py-16 md:py-24' },
  template: `
    <section aria-labelledby="faq-title" class="mx-auto grid w-full max-w-5xl gap-10 lg:grid-cols-[2fr_3fr] lg:gap-16">
      <div class="flex flex-col items-start gap-3 lg:sticky lg:top-[calc(var(--header-height,0px)+--spacing(8))] lg:self-start">
        <h2 id="faq-title" class="font-heading text-3xl font-semibold tracking-tight text-balance md:text-4xl">Frequently asked questions</h2>
        <p class="text-base text-pretty text-muted-foreground">Can't find your answer? Write to us, and a person replies within a day.</p>
        <a t0Button variant="outline" class="mt-3" href="mailto:hello@example.com">Ask a question</a>
      </div>

      <!-- The find bar of the browser also finds a closed answer, and opens it. -->
      <div t0Accordion aria-labelledby="faq-title" multiple hiddenUntilFound [defaultValue]="[questions[0].id]">
        @for (item of questions; track item.id) {
          <div t0AccordionItem [value]="item.id">
            <h3 t0AccordionHeader>
              <button t0AccordionTrigger>{{ item.question }}</button>
            </h3>
            <div t0AccordionPanel class="max-w-prose text-pretty">{{ item.answer }}</div>
          </div>
        }
      </div>
    </section>
  `,
})
export class Faq01 {
  protected readonly questions = [
    {
      id: 'trial',
      question: 'How does the free trial work?',
      answer: 'You get every feature for 14 days. We ask for no card, and nothing is charged when the trial ends. Your work stays readable until you pick a plan.',
    },
    {
      id: 'seats',
      question: 'Who counts as a seat?',
      answer: 'A person who can edit. People who only read or comment are free, and you can invite as many of them as you like.',
    },
    {
      id: 'change',
      question: 'Can I change my plan later?',
      answer: 'Yes, at any time. An upgrade starts at once and you pay for the days that are left. A downgrade starts with your next bill.',
    },
    {
      id: 'import',
      question: 'Can I bring my data from another tool?',
      answer: 'Yes. Import a CSV file, or connect the tool you use now and choose what to copy. Dates, owners and comments come along.',
    },
    {
      id: 'security',
      question: 'Where is my data stored?',
      answer: 'In the region you choose when you sign up, Europe or the United States. It is encrypted on disk and on the way, with a backup every day.',
    },
    {
      id: 'cancel',
      question: 'What happens when I cancel?',
      answer: 'Your plan runs until the end of the period you paid for. You can export everything before and for 30 days after, and then we delete it.',
    },
  ] as const;
}

import { Component, computed, signal } from '@angular/core';
import { LucideCheck } from '@lucide/angular';
import { AnimatedCounter } from '@/components/ui/animated-counter/animated-counter';
import { Badge } from '@/components/ui/badge/badge';
import { Button } from '@/components/ui/button/button';
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';
import { SegmentedControl, SegmentedControlIndicator, SegmentedControlItem } from '@/components/ui/segmented-control/segmented-control';
import { InView, Stagger, StaggerItem } from '@/lib/in-view';
import { PLANS, type Plan } from './data';

@Component({
  selector: 't0-pricing-01',
  imports: [
    AnimatedCounter,
    Badge,
    Button,
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    InView,
    LucideCheck,
    SegmentedControl,
    SegmentedControlIndicator,
    SegmentedControlItem,
    Stagger,
    StaggerItem,
  ],
  host: { class: 'block w-full px-6 py-16 md:py-24' },
  template: `
    <section aria-labelledby="pricing-01-title" class="mx-auto flex w-full max-w-5xl flex-col items-center gap-10">
      <div class="flex flex-col items-center gap-4 text-center">
        <h2 id="pricing-01-title" class="font-heading text-3xl font-semibold tracking-tight text-balance md:text-4xl">One price for each user</h2>
        <p class="max-w-xl text-base text-balance text-muted-foreground">Change the plan or cancel it whenever you want. A year costs 20% less than 12 months.</p>
        <div t0SegmentedControl aria-label="Billing" [(value)]="billing">
          <span t0SegmentedControlIndicator></span>
          <button t0SegmentedControlItem value="monthly">Monthly</button>
          <button t0SegmentedControlItem value="yearly">Yearly</button>
        </div>
        <p class="sr-only" aria-live="polite">{{ summary() }}</p>
      </div>
      <div t0Stagger class="grid w-full max-w-md gap-4 lg:max-w-none lg:grid-cols-3">
        @for (plan of plans; track plan.name) {
          <div t0Card t0StaggerItem t0InView [class]="plan.featured ? 'motion-reveal ring-2 ring-primary dark:ring-primary' : 'motion-reveal'">
            <div t0CardHeader>
              <h3 t0CardTitle>{{ plan.name }}</h3>
              <p t0CardDescription>{{ plan.description }}</p>
              @if (plan.featured) {
                <div t0CardAction><span t0Badge>Most popular</span></div>
              }
            </div>
            <div t0CardContent class="flex flex-1 flex-col gap-6">
              <div class="flex flex-col gap-1">
                <p class="flex items-baseline gap-2">
                  <span t0AnimatedCounter class="font-heading text-4xl font-semibold" [value]="price(plan)" [format]="dollars"></span>
                  <span class="text-muted-foreground">per user a month</span>
                </p>
                <p class="text-muted-foreground">{{ billed(plan) }}</p>
              </div>
              <ul class="flex flex-col gap-2">
                @for (feature of plan.features; track feature) {
                  <li class="flex items-start gap-2"><svg lucideCheck class="mt-[calc((1lh-1rem)/2)] size-4 shrink-0" />{{ feature }}</li>
                }
              </ul>
            </div>
            <div t0CardFooter>
              <a t0Button class="w-full" [variant]="plan.featured ? 'default' : 'outline'" href="#">{{ plan.action }}</a>
            </div>
          </div>
        }
      </div>
    </section>
  `,
})
export class Pricing01 {
  protected readonly plans = PLANS;
  protected readonly dollars: Intl.NumberFormatOptions = { style: 'currency', currency: 'USD', maximumFractionDigits: 0 };

  protected readonly billing = signal<string | null>('monthly');
  readonly #yearly = computed(() => this.billing() === 'yearly');

  /** What a screen reader says after a change. One sentence with all prices, because a price alone does not say whose it is. */
  protected readonly summary = computed(() => {
    const prices = this.plans.map((plan) => `${plan.name} $${this.price(plan)}`).join(', ');
    return `Prices per user a month, billed ${this.#yearly() ? 'yearly' : 'monthly'}: ${prices}.`;
  });

  protected price(plan: Plan): number {
    return this.#yearly() ? plan.yearly : plan.monthly;
  }

  protected billed(plan: Plan): string {
    if (!plan.monthly) return 'No bill, ever';
    return this.#yearly() ? `$${plan.yearly * 12} billed once a year` : 'Billed every month';
  }
}

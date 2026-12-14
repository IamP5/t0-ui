import { Component } from '@angular/core';
import { StatsCards } from './components/stats-cards';

@Component({
  selector: 't0-stats-01',
  imports: [StatsCards],
  host: { class: 'flex min-h-svh w-full items-center justify-center p-6 md:p-10' },
  template: `
    <section aria-labelledby="stats-01-title" class="flex w-full max-w-6xl flex-col gap-8 md:gap-10">
      <div class="mx-auto flex max-w-xl flex-col gap-3 text-center text-balance">
        <h2 id="stats-01-title" class="font-heading text-3xl font-semibold tracking-tight md:text-4xl">The platform in numbers</h2>
        <p class="text-muted-foreground">Measured across every region over the last 12 months.</p>
      </div>
      <t0-stats-cards />
    </section>
  `,
})
export class Stats01 {}

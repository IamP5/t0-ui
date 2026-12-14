import { Component, signal } from '@angular/core';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Marquee, MarqueeContent } from '@/components/ui/marquee/marquee';
import { Switch } from '@/components/ui/switch/switch';

@Component({
  selector: 'docs-marquee-controlled-demo',
  imports: [Card, CardContent, CardDescription, CardHeader, CardTitle, Field, FieldLabel, Marquee, MarqueeContent, Switch],
  host: { class: 'flex w-full flex-col gap-4' },
  template: `
    <div t0Marquee #marquee="t0Marquee" hideToggle aria-label="Reviews" gap="1rem" duration="50s" [(paused)]="paused">
      <ng-template t0MarqueeContent>
        @for (review of reviews; track review.name) {
          <div t0Card size="sm" class="w-64">
            <div t0CardHeader>
              <div t0CardTitle>{{ review.name }}</div>
              <div t0CardDescription>{{ review.role }}</div>
            </div>
            <div t0CardContent>{{ review.text }}</div>
          </div>
        }
      </ng-template>
    </div>
    @if (marquee.state().moving) {
      <div t0Field orientation="horizontal" class="w-fit self-center">
        <button t0Switch [(checked)]="paused"></button>
        <label t0FieldLabel>Hold still</label>
      </div>
    }
  `,
})
export class MarqueeControlledDemo {
  protected readonly paused = signal(false);

  protected readonly reviews = [
    { name: 'Ada Moreau', role: 'Product lead', text: 'We moved our release notes here in one afternoon.' },
    { name: 'Tom Okafor', role: 'Engineer', text: 'The search finds the ticket I mean, not the one I typed.' },
    { name: 'Ines Duarte', role: 'Designer', text: 'I can finally see which version the team talks about.' },
    { name: 'Sam Lindqvist', role: 'Support', text: 'Answers that took a day now take a coffee.' },
  ];
}

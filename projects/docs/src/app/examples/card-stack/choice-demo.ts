import { Component } from '@angular/core';
import { LucideCheck, LucideX } from '@lucide/angular';
import { Badge } from '@/components/ui/badge/badge';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import { CardStack, CardStackItem } from '@/components/ui/card-stack/card-stack';

@Component({
  selector: 'docs-card-stack-choice-demo',
  imports: [Badge, Button, Card, CardContent, CardDescription, CardHeader, CardStack, CardStackItem, CardTitle, LucideCheck, LucideX],
  template: `
    <div class="flex w-full max-w-xs flex-col gap-4">
      <div t0CardStack #stack="t0CardStack" aria-label="Invitations" class="sm:[--card-stack-bleed:--spacing(32)] lg:[--card-stack-bleed:--spacing(39)]">
        @for (invitation of invitations; track invitation.title) {
          <div t0CardStackItem [value]="invitation.title" [attr.aria-label]="invitation.title" class="group/invitation">
            <div t0Card>
              <div t0CardHeader>
                <div t0CardTitle>{{ invitation.title }}</div>
                <div t0CardDescription>{{ invitation.when }}</div>
              </div>
              <div t0CardContent class="grid items-center *:col-start-1 *:row-start-1">
                <p class="motion-effects group-data-direction/invitation:opacity-0">{{ invitation.where }}</p>
                <span t0Badge aria-hidden="true" class="motion-effects justify-self-start opacity-0 group-data-[direction=right]/invitation:opacity-100"><svg lucideCheck data-icon="inline-start" /> Accept</span>
                <span t0Badge aria-hidden="true" variant="secondary" class="motion-effects justify-self-end opacity-0 group-data-[direction=left]/invitation:opacity-100"><svg lucideX data-icon="inline-start" /> Decline</span>
              </div>
            </div>
          </div>
        }
      </div>
      <div class="grid grid-cols-2 gap-2">
        <button t0Button variant="outline" focusableWhenDisabled [disabled]="stack.empty()" (action)="stack.swipe('left')">Decline</button>
        <button t0Button variant="outline" focusableWhenDisabled [disabled]="stack.empty()" (action)="stack.swipe('right')">Accept</button>
      </div>
      <button t0Button variant="ghost" size="sm" class="self-center" focusableWhenDisabled [disabled]="!stack.history().length" (action)="stack.reset()">Bring them back</button>
    </div>
  `,
})
export class CardStackChoiceDemo {
  protected readonly invitations = [
    { title: 'Design review', when: 'Tuesday, 10:00', where: 'Studio, second floor' },
    { title: 'Lunch with Sofia', when: 'Wednesday, 12:30', where: 'Cafe by the canal' },
    { title: 'Release planning', when: 'Thursday, 15:00', where: 'Video call' },
  ];
}

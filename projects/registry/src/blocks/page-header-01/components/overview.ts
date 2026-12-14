import { Component } from '@angular/core';
import { LucideCircle, LucideCircleCheck, LucideCircleDashed } from '@lucide/angular';
import { Item, ItemContent, ItemDescription, ItemGroup, ItemMedia, ItemTitle } from '@/components/ui/item/item';
import { Progress, ProgressLabel, ProgressValue } from '@/components/ui/progress/progress';

@Component({
  selector: 't0-overview',
  imports: [
    Item,
    ItemContent,
    ItemDescription,
    ItemGroup,
    ItemMedia,
    ItemTitle,
    LucideCircle,
    LucideCircleCheck,
    LucideCircleDashed,
    Progress,
    ProgressLabel,
    ProgressValue,
  ],
  host: { class: 'flex flex-col gap-8' },
  template: `
    <div t0Progress [value]="31" [max]="40">
      <span t0ProgressLabel>Issues done</span>
      <span t0ProgressValue>31 of 40</span>
    </div>
    <section class="flex flex-col gap-3">
      <h2 class="font-medium">Milestones</h2>
      <div t0ItemGroup>
        @for (milestone of milestones; track milestone.name) {
          <div t0Item variant="outline" size="sm" role="listitem">
            <div t0ItemMedia variant="icon" [class]="milestone.state === 'planned' ? 'text-muted-foreground' : ''">
              @switch (milestone.state) {
                @case ('done') {
                  <svg lucideCircleCheck />
                }
                @case ('active') {
                  <svg lucideCircleDashed />
                }
                @case ('planned') {
                  <svg lucideCircle />
                }
              }
            </div>
            <div t0ItemContent>
              <div t0ItemTitle>{{ milestone.name }}</div>
              <p t0ItemDescription>{{ milestone.note }}</p>
            </div>
          </div>
        }
      </div>
    </section>
  `,
})
export class Overview {
  protected readonly milestones = [
    { name: 'Saved cards', note: 'Shipped on September 18.', state: 'done' },
    { name: 'One review step', note: 'In progress, due on October 1.', state: 'active' },
    { name: 'Rollout', note: 'Planned for October 14.', state: 'planned' },
  ] as const;
}

import { Component } from '@angular/core';
import { Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Item, ItemContent, ItemDescription, ItemFooter, ItemGroup } from '@/components/ui/item/item';
import { Progress } from '@/components/ui/progress/progress';

const TARGETS = [
  { name: 'Retirement', label: 'Retirement savings progress', goal: '$420,000', value: 65, saved: '$273,000' },
  { name: 'Real Estate', label: 'Real estate savings progress', goal: '$85,000', value: 32, saved: '$27,200' },
];

// Upstream's app/(app)/(root)/cards/savings-targets.tsx: the landing draws this card alone in one
// column. The preview-02 card of the same name is two cards side by side, made for a column twice
// as wide, and clips here.
@Component({
  selector: 'docs-landing-savings-targets',
  imports: [Card, CardContent, CardDescription, CardFooter, CardHeader, CardTitle, Item, ItemContent, ItemDescription, ItemFooter, ItemGroup, Progress],
  template: `
    <div t0Card>
      <div t0CardHeader>
        <div t0CardTitle>Savings Targets</div>
        <div t0CardDescription>
          Active milestones for 2024 across your portfolio. Monitor how close you are to each savings goal.
        </div>
      </div>
      <div t0CardContent>
        <div t0ItemGroup class="gap-3">
          @for (target of targets; track target.name) {
            <div t0Item variant="muted" role="listitem" class="flex-col items-stretch">
              <div t0ItemContent class="gap-3">
                <p t0ItemDescription class="font-heading text-xs font-medium tracking-wider text-muted-foreground uppercase">
                  {{ target.name }}
                </p>
                <span class="text-3xl font-semibold tabular-nums">{{ target.goal }}</span>
                <div t0Progress [value]="target.value" [attr.aria-label]="target.label"></div>
              </div>
              <div t0ItemFooter>
                <span class="text-sm text-muted-foreground">{{ target.value }}% achieved</span>
                <span class="text-sm font-medium tabular-nums">{{ target.saved }}</span>
              </div>
            </div>
          }
        </div>
      </div>
      <div t0CardFooter>
        <div t0CardDescription class="text-center">You have not met your targets for this year.</div>
      </div>
    </div>
  `,
})
export class LandingSavingsTargets {
  protected readonly targets = TARGETS;
}

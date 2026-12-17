import { Component, signal } from '@angular/core';
import { LucideRocket, LucideSprout, LucideTreePine } from '@lucide/angular';
import { MorphSelectContent } from '@/components/ui/morph-select/morph-select';
import { Select, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select/select';

@Component({
  selector: 'docs-morph-select-demo',
  imports: [LucideRocket, LucideSprout, LucideTreePine, MorphSelectContent, Select, SelectItem, SelectTrigger, SelectValue],
  template: `
    <ng-container t0Select [(value)]="plan" presentation="auto">
      <button t0SelectTrigger aria-label="Plan" class="w-40"><span t0SelectValue></span></button>
      <div t0MorphSelectContent class="w-64">
        <div class="p-1">
          <div t0SelectItem value="starter" label="Starter">
            <svg lucideSprout></svg>Starter<span class="ms-auto text-muted-foreground">Free</span>
          </div>
          <div t0SelectItem value="team" label="Team">
            <svg lucideTreePine></svg>Team<span class="ms-auto text-muted-foreground">$12</span>
          </div>
          <div t0SelectItem value="scale" label="Scale">
            <svg lucideRocket></svg>Scale<span class="ms-auto text-muted-foreground">$40</span>
          </div>
        </div>
      </div>
    </ng-container>
  `,
})
export class MorphSelectDemo {
  protected readonly plan = signal('team');
}

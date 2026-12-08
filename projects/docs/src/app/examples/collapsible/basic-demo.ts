import { Component } from '@angular/core';
import { LucideChevronDown } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent } from '@/components/ui/card/card';
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@/components/ui/collapsible/collapsible';

@Component({
  selector: 'docs-collapsible-basic-demo',
  imports: [Button, Card, CardContent, Collapsible, CollapsiblePanel, CollapsibleTrigger, LucideChevronDown],
  template: `
    <div t0Card class="mx-auto w-full max-w-sm">
      <div t0CardContent>
        <div t0Collapsible class="rounded-md data-open:bg-muted">
          <button t0CollapsibleTrigger variant="ghost" class="w-full">
            Product details
            <svg lucideChevronDown class="ml-auto group-data-open/button:rotate-180" />
          </button>
          <div t0CollapsiblePanel class="flex flex-col items-start gap-2 p-2.5 pt-0 text-sm">
            <div>This panel can be expanded or collapsed to reveal additional content.</div>
            <button t0Button size="xs">Learn More</button>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class CollapsibleBasicDemo {}

import { Component } from '@angular/core';
import { Button } from '@ui-sdk/angular/button';
import { Card, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';

@Component({
  selector: 'docs-card-hover-demo',
  imports: [Button, Card, CardDescription, CardHeader, CardTitle],
  template: `
    <div class="grid w-full max-w-xl gap-4 sm:grid-cols-2">
      @for (guide of guides; track guide.id) {
        <a uiButton [href]="'#' + guide.id" [attr.aria-labelledby]="guide.id + '-title'" class="group/lift outline-none">
          <div
            t0Card
            class="motion-morph h-full group-hover/lift:-translate-y-[calc(--spacing(1)*var(--motion-intensity))] group-hover/lift:shadow-lg group-focus-visible/lift:outline-2 group-focus-visible/lift:outline-ring"
          >
            <div t0CardHeader>
              <div t0CardTitle [id]="guide.id + '-title'">{{ guide.title }}</div>
              <div t0CardDescription>{{ guide.description }}</div>
            </div>
          </div>
        </a>
      }
    </div>
  `,
})
export class CardHoverDemo {
  protected readonly guides = [
    { id: 'invite', title: 'Invite your team', description: 'Add people by email and choose what each of them can change.' },
    { id: 'import', title: 'Import your data', description: 'Bring in a CSV file, or connect the tool you use now.' },
  ];
}

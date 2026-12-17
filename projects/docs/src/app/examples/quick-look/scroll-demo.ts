import { Component } from '@angular/core';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import {
  QuickLook,
  QuickLookBackdrop,
  QuickLookCard,
  QuickLookContent,
  QuickLookDescription,
  QuickLookShared,
  QuickLookTitle,
  QuickLookTrigger,
} from '@/components/ui/quick-look/quick-look';

@Component({
  selector: 'docs-quick-look-scroll-demo',
  imports: [
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
    QuickLook,
    QuickLookBackdrop,
    QuickLookCard,
    QuickLookContent,
    QuickLookDescription,
    QuickLookShared,
    QuickLookTitle,
    QuickLookTrigger,
  ],
  template: `
    <ng-container t0QuickLook>
      <div t0Card t0QuickLookCard class="w-full max-w-xs">
        <div t0CardHeader>
          <h3 t0CardTitle><button t0QuickLookTrigger>What changed in March</button></h3>
          <p t0CardDescription t0QuickLookShared="description">Twelve notes from the team</p>
        </div>
      </div>
      <div t0QuickLookBackdrop></div>
      <div t0QuickLookContent class="[--quick-look-width:36rem]">
        <div t0CardHeader class="pe-10">
          <h2 t0QuickLookTitle>What changed in March</h2>
          <p t0QuickLookDescription>Twelve notes from the team</p>
        </div>
        <ol t0CardContent class="flex list-decimal flex-col gap-4 ps-9 leading-relaxed">
          @for (note of notes; track $index) {
            <li>{{ note }}</li>
          }
        </ol>
      </div>
    </ng-container>
  `,
})
export class QuickLookScrollDemo {
  protected readonly notes = [
    'Search finds a word inside a file, not only in its name.',
    'A shared link can end on a day you choose.',
    'The sidebar keeps its width in each window.',
    'Comments load as you scroll, so a long thread opens at once.',
    'An export to CSV has the columns in the order you see.',
    'You can paste a picture straight into a comment.',
    'Every list has a key for the next and the last row.',
    'A draft stays on this device until you send it.',
    'The calendar starts on the first day of the week where you live.',
    'Two people can edit one table, and see where the other is.',
    'An invitation that was not answered can be sent again.',
    'Deleted files stay in the bin for thirty days.',
  ];
}

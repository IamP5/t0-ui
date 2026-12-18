import { Component, signal } from '@angular/core';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card/card';
import {
  QuickLook,
  QuickLookBackdrop,
  QuickLookCard,
  QuickLookClose,
  QuickLookContent,
  QuickLookDescription,
  QuickLookShared,
  QuickLookTitle,
  QuickLookTrigger,
} from '@/components/ui/quick-look/quick-look';

@Component({
  selector: 'docs-quick-look-lab',
  imports: [
    Card,
    CardContent,
    CardHeader,
    CardTitle,
    QuickLook,
    QuickLookBackdrop,
    QuickLookCard,
    QuickLookClose,
    QuickLookContent,
    QuickLookDescription,
    QuickLookShared,
    QuickLookTitle,
    QuickLookTrigger,
  ],
  template: `
    <div class="flex flex-col gap-6 text-sm">
      <p aria-live="polite">Last: {{ last() }}</p>

      <div class="grid grid-cols-2 gap-4">
        @for (size of sizes; track size) {
          <ng-container t0QuickLook (beforeOpenChange)="last.set($event.reason)">
            <div t0Card t0QuickLookCard [size]="size">
              <div t0CardHeader><h3 t0CardTitle><button t0QuickLookTrigger>Size {{ size }}</button></h3></div>
              <p t0QuickLookShared="text" class="px-(--card-spacing)">Text that breaks in other places in the panel than it does in the narrow card.</p>
            </div>
            <div t0QuickLookBackdrop></div>
            <div t0QuickLookContent [size]="size" [closeLabel]="'Leave ' + size">
              <div t0CardHeader>
                <h2 t0QuickLookTitle>Size {{ size }}</h2>
                <p t0QuickLookDescription>A description that the card has not.</p>
              </div>
              <p t0QuickLookShared="text" class="px-(--card-spacing)">Text that breaks in other places in the panel than it does in the narrow card.</p>
            </div>
          </ng-container>
        }
      </div>

      <ng-container t0QuickLook [dismissible]="false" (dismissAttempt)="last.set('refused ' + $event.reason)">
        <div t0Card t0QuickLookCard class="w-64">
          <div t0CardHeader><h3 t0CardTitle><button t0QuickLookTrigger>Only its button closes it</button></h3></div>
        </div>
        <div t0QuickLookBackdrop></div>
        <div t0QuickLookContent [showCloseButton]="false">
          <div t0CardHeader><h2 t0QuickLookTitle>Only its button closes it</h2></div>
          <div t0CardContent><button t0QuickLookClose variant="outline">Agree</button></div>
        </div>
      </ng-container>

      <ng-container t0QuickLook>
        <div t0Card t0QuickLookCard class="w-64">
          <div t0CardHeader><h3 t0CardTitle><button t0QuickLookTrigger disabled>Not yet</button></h3></div>
        </div>
        <div t0QuickLookContent><h2 t0QuickLookTitle>Not yet</h2></div>
      </ng-container>

      <div dir="rtl" lang="ar">
        <ng-container t0QuickLook>
          <div t0Card t0QuickLookCard class="w-64">
            <div t0QuickLookShared="media" class="h-20 bg-linear-to-br from-emerald-300 to-teal-600"></div>
            <div t0CardHeader><h3 t0CardTitle><button t0QuickLookTrigger>حديقة المدينة</button></h3></div>
          </div>
          <div t0QuickLookBackdrop></div>
          <div t0QuickLookContent dir="rtl" lang="ar" closeLabel="إغلاق">
            <div t0QuickLookShared="media" class="h-40 bg-linear-to-br from-emerald-300 to-teal-600"></div>
            <div t0CardHeader><h2 t0QuickLookTitle>حديقة المدينة</h2></div>
            <p t0CardContent>تفتح الحديقة كل يوم من الثامنة صباحا حتى غروب الشمس.</p>
          </div>
        </ng-container>
      </div>
    </div>
  `,
})
export class QuickLookLab {
  protected readonly sizes = ['default', 'sm'] as const;
  protected readonly last = signal('nothing yet');
}

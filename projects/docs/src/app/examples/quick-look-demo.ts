import { Component, signal } from '@angular/core';
import { LucideHeart } from '@lucide/angular';
import { Button } from '@/components/ui/button/button';
import { Card, CardAction, CardContent, CardDescription, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';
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
  selector: 'docs-quick-look-demo',
  imports: [
    Button,
    Card,
    CardAction,
    CardContent,
    CardDescription,
    CardFooter,
    CardHeader,
    CardTitle,
    LucideHeart,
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
    <div class="grid w-full max-w-lg gap-4 sm:grid-cols-2">
      @for (trip of trips; track trip.city) {
        <ng-container t0QuickLook>
          <div t0Card t0QuickLookCard>
            <div t0QuickLookShared="media" class="h-28" [style.background]="trip.colors"></div>
            <div t0CardHeader>
              <h3 t0CardTitle><button t0QuickLookTrigger>{{ trip.title }}</button></h3>
              <p t0CardDescription t0QuickLookShared="description">{{ trip.days }} days</p>
              <div t0CardAction>
                <button t0Button variant="ghost" size="icon-sm" [attr.aria-label]="'Like ' + trip.city" [attr.aria-pressed]="liked().has(trip.city)" (click)="like(trip.city)">
                  <svg lucideHeart [class.fill-current]="liked().has(trip.city)" />
                </button>
              </div>
            </div>
          </div>
          <div t0QuickLookBackdrop></div>
          <div t0QuickLookContent>
            <div t0QuickLookShared="media" class="h-52" [style.background]="trip.colors"></div>
            <div t0CardHeader>
              <h2 t0QuickLookTitle>{{ trip.title }}</h2>
              <p t0QuickLookDescription>{{ trip.days }} days</p>
            </div>
            <p t0CardContent class="leading-relaxed">{{ trip.text }}</p>
            <div t0CardFooter><button t0QuickLookClose variant="default">Done</button></div>
          </div>
        </ng-container>
      }
    </div>
  `,
})
export class QuickLookDemo {
  protected readonly trips = [
    {
      city: 'Kyoto',
      title: 'Temples in autumn',
      days: 5,
      colors: 'linear-gradient(135deg, oklch(0.87 0.15 85), oklch(0.6 0.2 28))',
      text: 'Start at Nanzen-ji before the first buses, and walk north along the canal. The maples turn in the third week of November. Two of the five days stay free, for rain or for a second look.',
    },
    {
      city: 'Lofoten',
      title: 'Cabins by the sea',
      days: 7,
      colors: 'linear-gradient(135deg, oklch(0.83 0.1 230), oklch(0.5 0.2 275))',
      text: 'One red cabin for each three nights, and a ferry between them. In June the sun does not set, so the long walk to Kvalvika can start after dinner.',
    },
  ];
  protected readonly liked = signal<ReadonlySet<string>>(new Set());

  protected like(city: string): void {
    this.liked.update((liked) => {
      const next = new Set(liked);
      if (!next.delete(city)) next.add(city);
      return next;
    });
  }
}

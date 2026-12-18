import { Component, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Card, CardContent, CardFooter, CardHeader, CardTitle } from '@/components/ui/card/card';
import {
  QuickLook,
  QuickLookBackdrop,
  QuickLookCard,
  QuickLookContent,
  QuickLookTitle,
  QuickLookTrigger,
} from '@/components/ui/quick-look/quick-look';

@Component({
  selector: 'docs-quick-look-controlled-demo',
  imports: [Button, Card, CardContent, CardFooter, CardHeader, CardTitle, QuickLook, QuickLookBackdrop, QuickLookCard, QuickLookContent, QuickLookTitle, QuickLookTrigger],
  template: `
    <div class="flex w-full max-w-xs flex-col items-start gap-4">
      <ng-container t0QuickLook [(open)]="open">
        <div t0Card t0QuickLookCard size="sm" class="w-full">
          <div t0CardHeader><h3 t0CardTitle><button t0QuickLookTrigger>Invoice 1042</button></h3></div>
          <p t0CardContent>{{ paid() ? 'Paid' : 'Due on Friday' }}</p>
        </div>
        <div t0QuickLookBackdrop></div>
        <div t0QuickLookContent size="sm" class="[--quick-look-width:24rem]">
          <div t0CardHeader><h2 t0QuickLookTitle>Invoice 1042</h2></div>
          <p t0CardContent>Twelve seats for April, 240 euros. Paying it marks the card and closes this view.</p>
          <div t0CardFooter><button t0Button size="sm" [disabled]="paid()" (click)="pay()">Pay now</button></div>
        </div>
      </ng-container>
      <button t0Button variant="outline" size="sm" (click)="open.set(true)">Show from here</button>
    </div>
  `,
})
export class QuickLookControlledDemo {
  protected readonly open = signal(false);
  protected readonly paid = signal(false);

  protected pay(): void {
    this.paid.set(true);
    this.open.set(false);
  }
}

import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Sheet, SheetBackdrop, SheetContent, SheetTitle, SheetTrigger, type SheetSide } from '@/components/ui/sheet/sheet';

@Component({
  selector: 'app-root',
  imports: [Sheet, SheetBackdrop, SheetContent, SheetTitle, SheetTrigger],
  template: `
    @for (side of sides; track side) {
      <ng-container t0Sheet>
        <button [id]="'open-' + side" t0SheetTrigger>{{ side }}</button>
        <div [id]="'shade-' + side" t0SheetBackdrop></div>
        <div [id]="side" t0SheetContent [side]="side">
          <h2 t0SheetTitle>{{ side }}</h2>
          <p>A sheet on the {{ side }}.</p>
          <ng-container t0Sheet>
            <button [id]="'more-' + side" t0SheetTrigger>More</button>
            <div [id]="'shade-over-' + side" t0SheetBackdrop></div>
            <div [id]="'over-' + side" t0SheetContent [side]="side"><h2 t0SheetTitle>More</h2></div>
          </ng-container>
        </div>
      </ng-container>
    }
  `,
})
export class App {
  protected readonly sides: readonly SheetSide[] = ['top', 'right', 'bottom', 'left'];

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });

import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { CardStack, CardStackItem, type CardStackDismiss, type CardStackDismissal } from '@/components/ui/card-stack/card-stack';
import { CardStackChoiceDemo } from '../../../projects/docs/src/app/examples/card-stack/choice-demo';

@Component({
  selector: 'app-root',
  imports: [CardStack, CardStackChoiceDemo, CardStackItem],
  template: `
    <div class="flex w-120 flex-col gap-6 p-10">
      <button id="before">Before</button>
      @if (shown()) {
        <div t0CardStack #stack="t0CardStack" id="stack" aria-label="Places" [dismissed]="owned() ? dismissed() : undefined" (dismissedChange)="changed($event)" (dismiss)="log($event)">
          @for (name of names(); track name) {
            <div t0CardStackItem [id]="name" [value]="name" [attr.aria-label]="name" class="max-w-80">
              <div [id]="name + '-card'" class="rounded-xl bg-card p-6 ring-1 ring-foreground/10" [style.min-height.px]="name === 'b' ? 200 : 160">
                {{ name }} <button [id]="name + '-inside'" (click)="stack.swipe('right')">Inside</button>
              </div>
            </div>
          }
          @if (stack.empty()) {
            <div id="empty"><button id="restart" (click)="stack.reset()">Start over</button></div>
          }
        </div>
        <div class="flex gap-2">
          <button id="left" (click)="stack.swipe('left')">Left</button>
          <button id="right" (click)="stack.swipe('right')">Right</button>
          <button id="undo" (click)="stack.undo()">Undo</button>
          <button id="reset" (click)="stack.reset()">Reset</button>
        </div>
      }
      <div id="choice"><docs-card-stack-choice-demo /></div>
    </div>
  `,
})
export class App {
  readonly shown = signal(true);
  readonly names = signal(['a', 'b', 'c', 'd', 'e']);
  readonly owned = signal(false);
  readonly dismissed = signal<readonly CardStackDismissal[]>([]);
  /** What `(dismiss)` does: nothing, take the card out of the list, or keep it. */
  readonly answer = signal<'' | 'remove' | 'cancel' | 'ignore'>('');
  readonly events: string[] = [];

  constructor() {
    Object.assign(globalThis, { app: this });
  }

  log(event: CardStackDismiss): void {
    this.events.push(`${event.value} ${event.direction} ${event.reason} ${event.source}`);
    if (this.answer() === 'cancel') event.cancel();
    if (this.answer() === 'remove') this.names.update((all) => all.filter((name) => name !== event.value));
  }

  changed(dismissed: readonly CardStackDismissal[]): void {
    if (this.answer() !== 'ignore') this.dismissed.set(dismissed);
  }
}

bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });

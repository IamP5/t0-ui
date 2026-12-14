import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { HoldToConfirm, HoldToConfirmProgress } from '@/components/ui/hold-to-confirm/hold-to-confirm';

@Component({
  selector: 'app-root',
  imports: [HoldToConfirm, HoldToConfirmProgress],
  template: `
    <div class="flex flex-col items-start gap-6 p-10">
      <div id="remove" t0HoldToConfirm [duration]="duration()" (confirm)="add('confirm')" (cancel)="add('cancel')">
        <span id="fill" t0HoldToConfirmProgress></span>
        Hold to delete this project for good
      </div>
      <div id="sign-out" t0HoldToConfirm variant="outline">
        <span t0HoldToConfirmProgress variant="ring" data-icon="inline-start"></span>
        Hold to sign out
      </div>
      <div id="box" [style.width.px]="width()">
        <div id="wide" t0HoldToConfirm class="w-full">Hold to reset</div>
      </div>
      <button id="after">After</button>
    </div>
  `,
})
export class App {
  readonly duration = signal<number | null>(null);
  readonly width = signal(300);
  readonly log: string[] = [];
  /** When each of `log` came. */
  readonly times: number[] = [];

  constructor() {
    Object.assign(globalThis, { app: this });
  }

  add(what: string): void {
    this.log.push(what);
    this.times.push(performance.now());
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });

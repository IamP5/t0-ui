import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { AlertDialog, AlertDialogClose, AlertDialogContent, AlertDialogTitle } from '@/components/ui/alert-dialog/alert-dialog';
import { HoldToConfirm, HoldToConfirmProgress } from '@/components/ui/hold-to-confirm/hold-to-confirm';

@Component({
  selector: 'app-root',
  imports: [AlertDialog, AlertDialogClose, AlertDialogContent, AlertDialogTitle, HoldToConfirm, HoldToConfirmProgress],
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
      <div id="asks" t0HoldToConfirm (confirm)="asking.set(true); add('asks')">Hold to ask again</div>
      <ng-container t0AlertDialog [(open)]="asking">
        <div t0AlertDialogContent>
          <h2 t0AlertDialogTitle>The password, please</h2>
          <button t0AlertDialogClose id="close">Close</button>
        </div>
      </ng-container>
      <div class="w-40">
        <div id="long" t0HoldToConfirm class="w-full" confirmLabel="Delete all of it for everyone" cancelLabel="Keep everything here as it is"><span id="long-text">Hold to delete this project for good</span></div>
      </div>
      <div class="w-40">
        <div id="two" t0HoldToConfirm class="w-full" confirmLabel="Delete all of it" cancelLabel="Keep it here">Hold to delete</div>
      </div>
      <button id="after">After</button>
      <div class="flex gap-2">
        <div id="row" t0HoldToConfirm confirmLabel="Delete for good" cancelLabel="Keep everything here" (cancel)="add('cancel')">Delete</div>
        <button id="beside" (click)="add('beside')">Beside</button>
      </div>
    </div>
  `,
})
export class App {
  readonly duration = signal<number | null>(null);
  readonly width = signal(300);
  readonly asking = signal(false);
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

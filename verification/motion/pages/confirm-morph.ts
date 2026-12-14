import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { AlertDialog, AlertDialogClose, AlertDialogContent, AlertDialogTitle } from '@/components/ui/alert-dialog/alert-dialog';
import { Button } from '@/components/ui/button/button';
import { ConfirmMorphDemo } from '../../../projects/docs/src/app/examples/confirm-morph-demo';
import { ConfirmMorphFullWidthDemo } from '../../../projects/docs/src/app/examples/confirm-morph/full-width-demo';
import { ConfirmMorphPendingDemo } from '../../../projects/docs/src/app/examples/confirm-morph/pending-demo';
import { ConfirmMorphSizesDemo } from '../../../projects/docs/src/app/examples/confirm-morph/sizes-demo';
import { ConfirmMorphTimeoutDemo } from '../../../projects/docs/src/app/examples/confirm-morph/timeout-demo';
import { ConfirmMorph, ConfirmMorphActions, ConfirmMorphCancel, ConfirmMorphConfirm, ConfirmMorphQuestion, ConfirmMorphTrigger } from '@/components/ui/confirm-morph/confirm-morph';

@Component({
  selector: 'app-root',
  imports: [
    Button,
    AlertDialog,
    AlertDialogClose,
    AlertDialogContent,
    AlertDialogTitle,
    ConfirmMorph,
    ConfirmMorphActions,
    ConfirmMorphCancel,
    ConfirmMorphConfirm,
    ConfirmMorphDemo,
    ConfirmMorphFullWidthDemo,
    ConfirmMorphPendingDemo,
    ConfirmMorphQuestion,
    ConfirmMorphSizesDemo,
    ConfirmMorphTimeoutDemo,
    ConfirmMorphTrigger,
  ],
  template: `
    <div class="flex flex-col items-start gap-6 p-10">
      <div id="short" t0ConfirmMorph [timeout]="timeout()" (confirm)="log.push('confirm')" (confirmingChange)="log.push($event ? 'asks' : 'rests')">
        <button id="delete" t0ConfirmMorphTrigger>Delete</button>
        <div id="answers" t0ConfirmMorphActions>
          <span t0ConfirmMorphQuestion>Delete this project?</span>
          <button id="yes" t0ConfirmMorphConfirm>Yes</button>
          <button id="no" t0ConfirmMorphCancel>No</button>
        </div>
      </div>
      <div [style.width.px]="width()">
        <div id="wide" t0ConfirmMorph class="w-full">
          <button id="wide-trigger" t0ConfirmMorphTrigger>Sign out</button>
          <div id="wide-answers" t0ConfirmMorphActions>
            <span t0ConfirmMorphQuestion>Sign out of every device you have ever used?</span>
            <button t0ConfirmMorphConfirm>Yes</button>
            <button id="wide-no" t0ConfirmMorphCancel>No</button>
          </div>
        </div>
      </div>
      <div t0ConfirmMorph (confirm)="asking.set(true)">
        <button id="again" t0ConfirmMorphTrigger>Ask twice</button>
        <div t0ConfirmMorphActions>
          <span t0ConfirmMorphQuestion>Sure?</span>
          <button id="again-yes" t0ConfirmMorphConfirm>Yes</button>
          <button id="again-no" t0ConfirmMorphCancel>No</button>
        </div>
      </div>
      <ng-container t0AlertDialog [(open)]="asking">
        <div t0AlertDialogContent>
          <h2 t0AlertDialogTitle>The password, please</h2>
          <button t0AlertDialogClose id="close">Close</button>
        </div>
      </ng-container>
      <div class="flex items-center gap-2">
        <div t0ConfirmMorph id="row" (confirm)="log.push('row')" (beforeConfirmingChange)="keeps && $event.reason === 'confirm-press' && $event.cancel()">
          <button id="row-trigger" t0ConfirmMorphTrigger>Delete one</button>
          <div t0ConfirmMorphActions>
            <span t0ConfirmMorphQuestion>Delete the first one?</span>
            <button id="row-yes" t0ConfirmMorphConfirm>Yes</button>
            <button id="row-no" t0ConfirmMorphCancel>No</button>
          </div>
        </div>
        <button id="beside" t0Button (click)="log.push('beside')">Beside</button>
      </div>
      <button id="after">After</button>
      <div id="demos" class="flex w-100 flex-col gap-6">
        <docs-confirm-morph-demo />
        <docs-confirm-morph-sizes-demo />
        <docs-confirm-morph-pending-demo />
        <docs-confirm-morph-timeout-demo />
        <docs-confirm-morph-full-width-demo />
      </div>
    </div>
  `,
})
export class App {
  readonly timeout = signal(0);
  readonly width = signal(260);
  readonly asking = signal(false);
  /** The app keeps the question of the row after a press of Yes. */
  keeps = false;
  readonly log: string[] = [];

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });

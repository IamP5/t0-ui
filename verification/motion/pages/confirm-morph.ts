import { Component, provideZonelessChangeDetection, signal } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { AlertDialog, AlertDialogClose, AlertDialogContent, AlertDialogTitle } from '@/components/ui/alert-dialog/alert-dialog';
import { ConfirmMorph, ConfirmMorphActions, ConfirmMorphCancel, ConfirmMorphConfirm, ConfirmMorphQuestion, ConfirmMorphTrigger } from '@/components/ui/confirm-morph/confirm-morph';

@Component({
  selector: 'app-root',
  imports: [
    AlertDialog,
    AlertDialogClose,
    AlertDialogContent,
    AlertDialogTitle,
    ConfirmMorph,
    ConfirmMorphActions,
    ConfirmMorphCancel,
    ConfirmMorphConfirm,
    ConfirmMorphQuestion,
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
      <button id="after">After</button>
    </div>
  `,
})
export class App {
  readonly timeout = signal(0);
  readonly width = signal(260);
  readonly asking = signal(false);
  readonly log: string[] = [];

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });

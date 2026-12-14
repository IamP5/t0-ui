import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog/alert-dialog';
import { Dialog, DialogBackdrop, DialogContent, DialogTitle, DialogTrigger } from '@/components/ui/dialog/dialog';
import { Sheet, SheetBackdrop, SheetContent, SheetTitle, SheetTrigger } from '@/components/ui/sheet/sheet';
import { AlertDialogHoldDemo } from '../../../projects/docs/src/app/examples/alert-dialog/hold-demo';

@Component({
  selector: 'app-root',
  imports: [
    AlertDialog, AlertDialogBackdrop, AlertDialogClose, AlertDialogContent, AlertDialogHoldDemo, AlertDialogTitle, AlertDialogTrigger,
    Dialog, DialogBackdrop, DialogContent, DialogTitle, DialogTrigger,
    Sheet, SheetBackdrop, SheetContent, SheetTitle, SheetTrigger,
  ],
  template: `
    <ng-container t0Dialog>
      <button id="open-dialog" t0DialogTrigger>Dialog</button>
      <div id="shade-dialog" t0DialogBackdrop></div>
      <div id="dialog" t0DialogContent>
        <h2 t0DialogTitle>Dialog</h2>
        <ng-container t0AlertDialog>
          <button id="ask-dialog" t0AlertDialogTrigger>Ask</button>
          <div id="shade-ask-dialog" t0AlertDialogBackdrop></div>
          <div id="question-dialog" t0AlertDialogContent><h2 t0AlertDialogTitle>Discard?</h2><button t0AlertDialogClose>Keep</button></div>
        </ng-container>
      </div>
    </ng-container>
    <ng-container t0Sheet>
      <button id="open-sheet" t0SheetTrigger>Sheet</button>
      <div id="shade-sheet" t0SheetBackdrop></div>
      <div id="sheet" t0SheetContent>
        <h2 t0SheetTitle>Sheet</h2>
        <ng-container t0AlertDialog>
          <button id="ask-sheet" t0AlertDialogTrigger>Ask</button>
          <div id="shade-ask-sheet" t0AlertDialogBackdrop></div>
          <div id="question-sheet" t0AlertDialogContent><h2 t0AlertDialogTitle>Discard?</h2><button t0AlertDialogClose>Keep</button></div>
        </ng-container>
      </div>
    </ng-container>
    <ng-container t0AlertDialog>
      <button id="open-alert" t0AlertDialogTrigger>Alert</button>
      <div id="shade-alert" t0AlertDialogBackdrop></div>
      <div id="alert" t0AlertDialogContent>
        <h2 t0AlertDialogTitle>Alert</h2>
        <p class="h-40">The first question.</p>
        <button t0AlertDialogClose>Cancel</button>
        <ng-container t0AlertDialog>
          <button id="ask-alert" t0AlertDialogTrigger>Ask</button>
          <div id="shade-ask-alert" t0AlertDialogBackdrop></div>
          <div id="question-alert" t0AlertDialogContent><h2 t0AlertDialogTitle>Discard?</h2><button t0AlertDialogClose>Keep</button></div>
        </ng-container>
      </div>
    </ng-container>
    <docs-alert-dialog-hold-demo />
  `,
})
export class App {
  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });

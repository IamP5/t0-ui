import { Component } from '@angular/core';
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog/alert-dialog';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-alert-dialog-basic-demo',
  imports: [
    AlertDialog,
    AlertDialogBackdrop,
    AlertDialogClose,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogTitle,
    AlertDialogTrigger,
    PopupLazy,
  ],
  template: `
    <ng-container t0AlertDialog>
      <button t0AlertDialogTrigger variant="outline">Show Dialog</button>
      <div t0AlertDialogBackdrop></div>
      <div t0AlertDialogContent>
        <ng-container *t0PopupLazy>
          <div t0AlertDialogHeader>
            <h2 t0AlertDialogTitle>Are you absolutely sure?</h2>
            <p t0AlertDialogDescription>
              This action cannot be undone. This will permanently delete your account and remove your data from our
              servers.
            </p>
          </div>
          <div t0AlertDialogFooter>
            <button t0AlertDialogClose>Cancel</button>
            <button
              t0AlertDialogClose
              value="confirm"
              variant="default"
              data-agent-confirm="Permanently deletes your account and removes your data from our servers"
            >
              Continue
            </button>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class AlertDialogBasicDemo {}

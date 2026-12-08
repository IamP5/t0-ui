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
  selector: 'docs-alert-dialog-small-demo',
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
      <div t0AlertDialogContent size="sm">
        <ng-container *t0PopupLazy>
          <div t0AlertDialogHeader>
            <h2 t0AlertDialogTitle>Allow accessory to connect?</h2>
            <p t0AlertDialogDescription>Do you want to allow the USB accessory to connect to this device?</p>
          </div>
          <div t0AlertDialogFooter>
            <button t0AlertDialogClose>Don't allow</button>
            <button t0AlertDialogClose value="confirm" variant="default">Allow</button>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class AlertDialogSmallDemo {}

import { Component, signal } from '@angular/core';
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
import { HoldToConfirm, HoldToConfirmProgress } from '@/components/ui/hold-to-confirm/hold-to-confirm';
import { PopupLazy } from '@/lib/popup';

// The button that is held does not close the dialog, so `(confirm)` does. `cancelLabel` goes back
// to the hold and leaves the dialog open, so its name says so.
@Component({
  selector: 'docs-alert-dialog-hold-demo',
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
    HoldToConfirm,
    HoldToConfirmProgress,
    PopupLazy,
  ],
  template: `
    <div class="flex flex-col items-center gap-3 text-sm">
      <ng-container t0AlertDialog [(open)]="open">
        <button t0AlertDialogTrigger variant="outline">Delete Workspace</button>
        <div t0AlertDialogBackdrop></div>
        <div t0AlertDialogContent>
          <ng-container *t0PopupLazy>
            <div t0AlertDialogHeader>
              <h2 t0AlertDialogTitle>Delete this workspace?</h2>
              <p t0AlertDialogDescription>
                All 14 projects and their files are deleted for everyone. This cannot be undone.
              </p>
            </div>
            <div t0AlertDialogFooter>
              <button t0AlertDialogClose>Keep it</button>
              <div
                t0HoldToConfirm
                cancelLabel="Hold"
                confirmLabel="Delete now"
                question="Delete the workspace for good?"
                data-agent-confirm="Deletes the workspace and its 14 projects for everyone"
                (confirm)="remove()"
              >
                <span t0HoldToConfirmProgress></span>
                Hold to delete
              </div>
            </div>
          </ng-container>
        </div>
      </ng-container>
      <p aria-live="polite" class="text-muted-foreground">{{ deleted() ? 'The workspace is deleted.' : '14 projects' }}</p>
    </div>
  `,
})
export class AlertDialogHoldDemo {
  protected readonly open = signal(false);
  protected readonly deleted = signal(false);

  protected remove(): void {
    this.deleted.set(true);
    this.open.set(false);
  }
}

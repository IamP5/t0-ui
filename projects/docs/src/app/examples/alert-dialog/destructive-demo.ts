import { Component } from '@angular/core';
import { LucideTrash2 } from '@lucide/angular';
import {
  AlertDialog,
  AlertDialogBackdrop,
  AlertDialogClose,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogMedia,
  AlertDialogTitle,
  AlertDialogTrigger,
} from '@/components/ui/alert-dialog/alert-dialog';
import { PopupLazy } from '@/lib/popup';

// The trigger's name holds the answer's visible word, so the answer is named "Delete forever" for agents.
@Component({
  selector: 'docs-alert-dialog-destructive-demo',
  imports: [
    AlertDialog,
    AlertDialogBackdrop,
    AlertDialogClose,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogMedia,
    AlertDialogTitle,
    AlertDialogTrigger,
    LucideTrash2,
    PopupLazy,
  ],
  template: `
    <ng-container t0AlertDialog>
      <button t0AlertDialogTrigger variant="destructive">Delete Chat</button>
      <div t0AlertDialogBackdrop></div>
      <div t0AlertDialogContent size="sm">
        <ng-container *t0PopupLazy>
          <div t0AlertDialogHeader>
            <div
              t0AlertDialogMedia
              class="bg-destructive/10 text-destructive dark:bg-destructive/20 dark:text-destructive"
            >
              <svg lucideTrash2 />
            </div>
            <h2 t0AlertDialogTitle>Delete chat?</h2>
            <p t0AlertDialogDescription>
              This will permanently delete this chat conversation. View <a href="#">Settings</a> delete any memories
              saved during this chat.
            </p>
          </div>
          <div t0AlertDialogFooter>
            <button t0AlertDialogClose variant="outline">Cancel</button>
            <button
              t0AlertDialogClose
              value="confirm"
              variant="destructive"
              aria-label="Delete forever"
              data-agent-confirm="Permanently deletes this chat conversation"
            >
              Delete
            </button>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class AlertDialogDestructiveDemo {}

import { Component } from '@angular/core';
import { LucideCircleFadingPlus } from '@lucide/angular';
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

@Component({
  selector: 'docs-alert-dialog-media-demo',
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
    LucideCircleFadingPlus,
    PopupLazy,
  ],
  template: `
    <ng-container t0AlertDialog>
      <button t0AlertDialogTrigger variant="outline">Share Project</button>
      <div t0AlertDialogBackdrop></div>
      <div t0AlertDialogContent>
        <ng-container *t0PopupLazy>
          <div t0AlertDialogHeader>
            <div t0AlertDialogMedia>
              <svg lucideCircleFadingPlus />
            </div>
            <h2 t0AlertDialogTitle>Share this project?</h2>
            <p t0AlertDialogDescription>Anyone with the link will be able to view and edit this project.</p>
          </div>
          <div t0AlertDialogFooter>
            <button t0AlertDialogClose>Cancel</button>
            <button
              t0AlertDialogClose
              value="confirm"
              variant="default"
              data-agent-confirm="Lets anyone with the link view and edit this project"
            >
              Share
            </button>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class AlertDialogMediaDemo {}

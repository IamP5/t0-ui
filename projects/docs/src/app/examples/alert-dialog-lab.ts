import { Component } from '@angular/core';
import { LucideBluetooth, LucideCircleFadingPlus, LucideTrash } from '@lucide/angular';
import {
  AlertDialog,
  AlertDialogAction,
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

@Component({
  selector: 'docs-alert-dialog-lab',
  imports: [
    AlertDialog,
    AlertDialogAction,
    AlertDialogBackdrop,
    AlertDialogClose,
    AlertDialogContent,
    AlertDialogDescription,
    AlertDialogFooter,
    AlertDialogHeader,
    AlertDialogMedia,
    AlertDialogTitle,
    AlertDialogTrigger,
    LucideBluetooth,
    LucideCircleFadingPlus,
    LucideTrash,
  ],
  template: `
    <div class="flex flex-wrap items-center gap-2">
      <ng-container t0AlertDialog>
        <button t0AlertDialogTrigger variant="outline">Share project</button>
        <div t0AlertDialogBackdrop></div>
        <div t0AlertDialogContent>
          <div t0AlertDialogHeader>
            <div t0AlertDialogMedia>
              <svg lucideCircleFadingPlus />
            </div>
            <h2 t0AlertDialogTitle>Share this project?</h2>
            <p t0AlertDialogDescription>
              Anyone with the link can view and edit this project. The middle button is an action: it leaves the question open.
            </p>
          </div>
          <div t0AlertDialogFooter>
            <button t0AlertDialogClose>Cancel</button>
            <button t0AlertDialogAction variant="secondary">Copy link</button>
            <button t0AlertDialogClose value="confirm" variant="default" data-agent-confirm="Shares the project with anyone who has the link">
              Share now
            </button>
          </div>
        </div>
      </ng-container>

      <ng-container t0AlertDialog>
        <button t0AlertDialogTrigger variant="outline">Connect accessory</button>
        <div t0AlertDialogBackdrop></div>
        <div t0AlertDialogContent size="sm">
          <div t0AlertDialogHeader>
            <div t0AlertDialogMedia>
              <svg lucideBluetooth />
            </div>
            <h2 t0AlertDialogTitle>Allow accessory to connect?</h2>
            <p t0AlertDialogDescription>Do you want to allow the USB accessory to connect to this device?</p>
          </div>
          <div t0AlertDialogFooter>
            <button t0AlertDialogClose>Don't allow</button>
            <button t0AlertDialogClose value="confirm" variant="default">Allow</button>
          </div>
        </div>
      </ng-container>

      <ng-container t0AlertDialog>
        <button t0AlertDialogTrigger variant="destructive">Delete Chat</button>
        <div t0AlertDialogBackdrop></div>
        <div t0AlertDialogContent size="sm">
          <div t0AlertDialogHeader>
            <div t0AlertDialogMedia class="bg-destructive/10 text-destructive dark:bg-destructive/20 dark:text-destructive">
              <svg lucideTrash />
            </div>
            <h2 t0AlertDialogTitle>Delete chat?</h2>
            <p t0AlertDialogDescription>This will permanently delete this chat conversation.</p>
          </div>
          <div t0AlertDialogFooter>
            <button t0AlertDialogClose>Keep chat</button>
            <button t0AlertDialogClose value="confirm" variant="destructive" data-agent-confirm="Permanently deletes this chat conversation">
              Erase forever
            </button>
          </div>
        </div>
      </ng-container>

      <ng-container t0AlertDialog>
        <button t0AlertDialogTrigger class="text-sm underline underline-offset-4">Sign out</button>
        <div t0AlertDialogBackdrop></div>
        <div t0AlertDialogContent size="sm">
          <div t0AlertDialogHeader>
            <h2 t0AlertDialogTitle>Sign out of this device?</h2>
            <p t0AlertDialogDescription>A trigger with no variant keeps the look of its element. This question has no media.</p>
          </div>
          <div t0AlertDialogFooter>
            <button t0AlertDialogClose>Stay signed in</button>
            <button t0AlertDialogClose value="confirm" variant="default">Sign out now</button>
          </div>
        </div>
      </ng-container>
    </div>
  `,
})
export class AlertDialogLab {}

import { Component } from '@angular/core';
import {
  Dialog,
  DialogBackdrop,
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog/dialog';
import { Input } from '@/components/ui/input/input';
import { Label } from '@/components/ui/label/label';
import { PopupLazy } from '@/lib/popup';

// The corner button is named "Close dialog", so its name and the footer's "Close" stay apart.
@Component({
  selector: 'docs-dialog-close-button-demo',
  imports: [
    Dialog,
    DialogBackdrop,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    Input,
    Label,
    PopupLazy,
  ],
  template: `
    <ng-container t0Dialog>
      <button t0DialogTrigger variant="outline">Share</button>
      <div t0DialogBackdrop></div>
      <div t0DialogContent class="sm:max-w-md" closeLabel="Close dialog">
        <ng-container *t0PopupLazy>
          <div t0DialogHeader>
            <h2 t0DialogTitle>Share link</h2>
            <p t0DialogDescription>Anyone who has this link will be able to view this.</p>
          </div>
          <div class="flex items-center gap-2">
            <div class="grid flex-1 gap-2">
              <label t0Label for="dialog-share-link" class="sr-only">Link</label>
              <input t0Input id="dialog-share-link" defaultValue="https://ui.shadcn.com/docs/installation" readonly />
            </div>
          </div>
          <div t0DialogFooter class="sm:justify-start">
            <button t0DialogClose variant="default" type="button">Close</button>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class DialogCloseButtonDemo {}

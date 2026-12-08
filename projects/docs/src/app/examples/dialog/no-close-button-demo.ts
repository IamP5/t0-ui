import { Component } from '@angular/core';
import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog/dialog';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-dialog-no-close-button-demo',
  imports: [Dialog, DialogBackdrop, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, PopupLazy],
  template: `
    <ng-container t0Dialog>
      <button t0DialogTrigger variant="outline">No Close Button</button>
      <div t0DialogBackdrop></div>
      <div t0DialogContent [showCloseButton]="false">
        <div *t0PopupLazy t0DialogHeader>
          <h2 t0DialogTitle>No Close Button</h2>
          <p t0DialogDescription>This dialog doesn't have a close button in the top-right corner.</p>
        </div>
      </div>
    </ng-container>
  `,
})
export class DialogNoCloseButtonDemo {}

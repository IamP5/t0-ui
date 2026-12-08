import { Component } from '@angular/core';
import {
  Sheet,
  SheetBackdrop,
  SheetContent,
  SheetDescription,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet/sheet';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-sheet-no-close-button-demo',
  imports: [PopupLazy, Sheet, SheetBackdrop, SheetContent, SheetDescription, SheetHeader, SheetTitle, SheetTrigger],
  template: `
    <ng-container t0Sheet>
      <button t0SheetTrigger variant="outline">Open Sheet</button>
      <div t0SheetBackdrop></div>
      <div t0SheetContent [showCloseButton]="false">
        <ng-container *t0PopupLazy>
          <div t0SheetHeader>
            <h2 t0SheetTitle>No Close Button</h2>
            <p t0SheetDescription>
              This sheet doesn't have a close button in the top-right corner. Click outside to close.
            </p>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class SheetNoCloseButtonDemo {}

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
import { PopupLazy } from '@/lib/popup';

// The corner button is named "Close dialog", so its name and the footer's "Close" stay apart.
@Component({
  selector: 'docs-dialog-sticky-footer-demo',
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
    PopupLazy,
  ],
  template: `
    <ng-container t0Dialog>
      <button t0DialogTrigger variant="outline">Sticky Footer</button>
      <div t0DialogBackdrop></div>
      <div t0DialogContent closeLabel="Close dialog">
        <ng-container *t0PopupLazy>
          <div t0DialogHeader>
            <h2 t0DialogTitle>Sticky Footer</h2>
            <p t0DialogDescription>This dialog has a sticky footer that stays visible while the content scrolls.</p>
          </div>
          <div class="-mx-4 no-scrollbar max-h-[50vh] overflow-y-auto px-4">
            @for (paragraph of paragraphs; track $index) {
              <p class="mb-4 leading-normal">{{ paragraph }}</p>
            }
          </div>
          <div t0DialogFooter>
            <button t0DialogClose variant="outline">Close</button>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class DialogStickyFooterDemo {
  protected readonly paragraphs = Array.from(
    { length: 10 },
    () =>
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.',
  );
}

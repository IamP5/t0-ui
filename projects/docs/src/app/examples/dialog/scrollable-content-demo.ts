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
  selector: 'docs-dialog-scrollable-content-demo',
  imports: [Dialog, DialogBackdrop, DialogContent, DialogDescription, DialogHeader, DialogTitle, DialogTrigger, PopupLazy],
  template: `
    <ng-container t0Dialog>
      <button t0DialogTrigger variant="outline">Scrollable Content</button>
      <div t0DialogBackdrop></div>
      <div t0DialogContent>
        <ng-container *t0PopupLazy>
          <div t0DialogHeader>
            <h2 t0DialogTitle>Scrollable Content</h2>
            <p t0DialogDescription>This is a dialog with scrollable content.</p>
          </div>
          <div class="-mx-4 no-scrollbar max-h-[50vh] overflow-y-auto px-4">
            @for (paragraph of paragraphs; track $index) {
              <p class="mb-4 leading-normal">{{ paragraph }}</p>
            }
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class DialogScrollableContentDemo {
  protected readonly paragraphs = Array.from(
    { length: 10 },
    () =>
      'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.',
  );
}

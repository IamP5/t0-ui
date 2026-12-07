import { Component } from '@angular/core';
import { Example, ExampleWrapper } from '@/components/example';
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

const PARAGRAPH =
  'Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in culpa qui officia deserunt mollit anim id est laborum.';

@Component({
  selector: 't0-dialog-example',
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
    Example,
    ExampleWrapper,
    PopupLazy,
  ],
  template: `
    <div t0ExampleWrapper>
      <div t0Example title="Scrollable Content" contentClass="items-center justify-center">
        <ng-container t0Dialog>
          <button t0DialogTrigger variant="outline">Scrollable Content</button>
          <div t0DialogBackdrop></div>
          <div t0DialogContent>
            <ng-container *t0PopupLazy>
              <div t0DialogHeader>
                <h2 t0DialogTitle>Scrollable Content</h2>
                <p t0DialogDescription>This is a dialog with scrollable content.</p>
              </div>
              <div class="no-scrollbar -mx-4 max-h-[70vh] overflow-y-auto px-4">
                @for (paragraph of paragraphs; track $index) {
                  <p class="mb-4 leading-normal">{{ paragraph }}</p>
                }
              </div>
            </ng-container>
          </div>
        </ng-container>
      </div>

      <div t0Example title="With Sticky Footer" contentClass="items-center justify-center">
        <ng-container t0Dialog>
          <button t0DialogTrigger variant="outline">Sticky Footer</button>
          <div t0DialogBackdrop></div>
          <div t0DialogContent>
            <ng-container *t0PopupLazy>
              <div t0DialogHeader>
                <h2 t0DialogTitle aria-label="Sticky Footer">Scrollable Content</h2>
                <p t0DialogDescription>This is a dialog with scrollable content.</p>
              </div>
              <div class="no-scrollbar -mx-4 max-h-[70vh] overflow-y-auto px-4">
                @for (paragraph of paragraphs; track $index) {
                  <p class="mb-4 leading-normal">{{ paragraph }}</p>
                }
              </div>
              <div t0DialogFooter>
                <button t0DialogClose variant="outline" aria-label="Close, footer">Close</button>
              </div>
            </ng-container>
          </div>
        </ng-container>
      </div>

      <div t0Example title="No Close Button" contentClass="items-center justify-center">
        <ng-container t0Dialog>
          <button t0DialogTrigger variant="outline">No Close Button</button>
          <div t0DialogBackdrop></div>
          <div t0DialogContent [showCloseButton]="false">
            <ng-container *t0PopupLazy>
              <div t0DialogHeader>
                <h2 t0DialogTitle>No Close Button</h2>
                <p t0DialogDescription>This dialog doesn't have a close button in the top-right corner.</p>
              </div>
              <div t0DialogFooter>
                <button t0DialogClose variant="outline">Close</button>
              </div>
            </ng-container>
          </div>
        </ng-container>
      </div>
    </div>
  `,
})
export class DialogExample {
  protected readonly paragraphs = Array.from({ length: 10 }, () => PARAGRAPH);
}

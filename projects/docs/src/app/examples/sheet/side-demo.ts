import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import {
  Sheet,
  SheetBackdrop,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetTitle,
  SheetTrigger,
} from '@/components/ui/sheet/sheet';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-sheet-side-demo',
  imports: [
    Button,
    PopupLazy,
    Sheet,
    SheetBackdrop,
    SheetClose,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetTitle,
    SheetTrigger,
  ],
  template: `
    <div class="flex flex-wrap gap-2">
      @for (side of sides; track side) {
        <ng-container t0Sheet>
          <button t0SheetTrigger variant="outline" class="capitalize">{{ side }}</button>
          <div t0SheetBackdrop></div>
          <div t0SheetContent [side]="side" class="data-[side=bottom]:max-h-[50vh] data-[side=top]:max-h-[50vh]">
            <ng-container *t0PopupLazy>
              <div t0SheetHeader>
                <h2 t0SheetTitle>Edit profile</h2>
                <p t0SheetDescription>Make changes to your profile here. Click save when you're done.</p>
              </div>
              <div class="no-scrollbar overflow-y-auto px-4">
                @for (paragraph of paragraphs; track $index) {
                  <p class="mb-2 leading-relaxed">
                    Lorem ipsum dolor sit amet, consectetur adipiscing elit. Sed do eiusmod tempor incididunt ut labore
                    et dolore magna aliqua. Ut enim ad minim veniam, quis nostrud exercitation ullamco laboris nisi ut
                    aliquip ex ea commodo consequat. Duis aute irure dolor in reprehenderit in voluptate velit esse
                    cillum dolore eu fugiat nulla pariatur. Excepteur sint occaecat cupidatat non proident, sunt in
                    culpa qui officia deserunt mollit anim id est laborum.
                  </p>
                }
              </div>
              <div t0SheetFooter>
                <button t0Button type="submit">Save changes</button>
                <button t0SheetClose variant="outline">Cancel</button>
              </div>
            </ng-container>
          </div>
        </ng-container>
      }
    </div>
  `,
})
export class SheetSideDemo {
  protected readonly sides = ['top', 'right', 'bottom', 'left'] as const;
  protected readonly paragraphs = Array.from({ length: 10 });
}

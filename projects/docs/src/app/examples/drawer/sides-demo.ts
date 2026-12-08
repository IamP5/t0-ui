import { Component } from '@angular/core';
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer/drawer';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-drawer-sides-demo',
  imports: [
    Drawer,
    DrawerBackdrop,
    DrawerClose,
    DrawerContent,
    DrawerDescription,
    DrawerFooter,
    DrawerHeader,
    DrawerTitle,
    DrawerTrigger,
    PopupLazy,
  ],
  template: `
    <ng-container t0Drawer side="left">
      <button t0DrawerTrigger variant="secondary">Open Left Drawer</button>
      <div t0DrawerBackdrop></div>
      <div t0DrawerContent>
        <ng-container *t0PopupLazy>
          <div t0DrawerHeader>
            <h2 t0DrawerTitle>Move Goal</h2>
            <p t0DrawerDescription>Set your daily activity goal.</p>
          </div>
          <div class="flex-1 p-4">
            <div class="size-full rounded-2xl bg-muted"></div>
          </div>
          <div t0DrawerFooter>
            <button t0DrawerClose variant="default">Close</button>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class DrawerSidesDemo {}

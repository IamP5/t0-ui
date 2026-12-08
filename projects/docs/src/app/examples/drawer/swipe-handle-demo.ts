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
  selector: 'docs-drawer-swipe-handle-demo',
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
    <ng-container t0Drawer showSwipeHandle>
      <button t0DrawerTrigger variant="secondary">Open Drawer</button>
      <div t0DrawerBackdrop></div>
      <div t0DrawerContent>
        <ng-container *t0PopupLazy>
          <div t0DrawerHeader>
            <h2 t0DrawerTitle>Drawer</h2>
            <p t0DrawerDescription>Drawer with a swipe handle.</p>
          </div>
          <div class="flex-1 p-4">
            <div
              class="rounded-2xl bg-muted group-data-[swipe-axis=x]/drawer-popup:size-full group-data-[swipe-axis=y]/drawer-popup:h-80 group-data-[swipe-axis=y]/drawer-popup:w-full"
            ></div>
          </div>
          <div t0DrawerFooter>
            <button t0DrawerClose variant="default">Close</button>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class DrawerSwipeHandleDemo {}

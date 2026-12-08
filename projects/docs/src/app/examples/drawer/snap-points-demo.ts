import { Component } from '@angular/core';
import type { SnapPoint } from '@ui-sdk/angular/drawer';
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
  selector: 'docs-drawer-snap-points-demo',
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
    <ng-container t0Drawer showSwipeHandle [snapPoints]="snapPoints">
      <button t0DrawerTrigger variant="outline">Open Snap Drawer</button>
      <div t0DrawerBackdrop></div>
      <div t0DrawerContent class="data-[swipe-axis=y]:h-[calc(100dvh-6rem)]">
        <ng-container *t0PopupLazy>
          <div t0DrawerHeader>
            <h2 t0DrawerTitle>Snap points</h2>
            <p t0DrawerDescription>
              Drag the drawer to snap between a compact peek and a near full-height view.
            </p>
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
export class DrawerSnapPointsDemo {
  protected readonly snapPoints: SnapPoint[] = ['31rem', 1];
}

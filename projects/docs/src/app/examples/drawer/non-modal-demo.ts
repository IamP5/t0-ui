import { Component } from '@angular/core';
import {
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerFooter,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer/drawer';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-drawer-non-modal-demo',
  imports: [Drawer, DrawerClose, DrawerContent, DrawerFooter, DrawerHeader, DrawerTitle, DrawerTrigger, PopupLazy],
  template: `
    <ng-container t0Drawer [modal]="false" side="right">
      <button t0DrawerTrigger variant="outline">Non Modal</button>
      <div t0DrawerContent>
        <ng-container *t0PopupLazy>
          <div t0DrawerHeader>
            <h2 t0DrawerTitle>Non Modal Drawer</h2>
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
export class DrawerNonModalDemo {}

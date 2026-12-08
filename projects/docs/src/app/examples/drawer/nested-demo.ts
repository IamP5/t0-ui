import { Component, computed } from '@angular/core';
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
import { injectIsMobile } from '@/lib/use-mobile';

@Component({
  selector: 'docs-drawer-nested-demo',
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
    <ng-container t0Drawer [showSwipeHandle]="isMobile()" [side]="side()">
      <button t0DrawerTrigger variant="secondary">Open Drawer</button>
      <div t0DrawerBackdrop></div>
      <div t0DrawerContent>
        <ng-container *t0PopupLazy>
          <div t0DrawerHeader>
            <h2 t0DrawerTitle>Drawer</h2>
            <p t0DrawerDescription>Open another drawer from the same direction.</p>
          </div>
          <div class="flex-1 p-4">
            <div
              class="bg-muted group-data-[swipe-axis=x]/drawer-popup:size-full group-data-[swipe-axis=y]/drawer-popup:aspect-video group-data-[swipe-axis=y]/drawer-popup:w-full"
            ></div>
          </div>
          <div t0DrawerFooter>
            <ng-container t0Drawer [showSwipeHandle]="isMobile()" [side]="side()">
              <button t0DrawerTrigger variant="outline">Open Nested Drawer</button>
              <div t0DrawerBackdrop></div>
              <div t0DrawerContent>
                <ng-container *t0PopupLazy>
                  <div t0DrawerHeader>
                    <h2 t0DrawerTitle>Nested Drawer</h2>
                    <p t0DrawerDescription>The parent drawer stays mounted behind this one.</p>
                  </div>
                  <div class="flex-1 p-4">
                    <div
                      class="bg-muted group-data-[swipe-axis=x]/drawer-popup:size-full group-data-[swipe-axis=y]/drawer-popup:aspect-video group-data-[swipe-axis=y]/drawer-popup:w-full"
                    ></div>
                  </div>
                  <div t0DrawerFooter>
                    <ng-container t0Drawer [showSwipeHandle]="isMobile()" [side]="side()">
                      <button t0DrawerTrigger variant="outline">Open Third Drawer</button>
                      <div t0DrawerBackdrop></div>
                      <div t0DrawerContent>
                        <ng-container *t0PopupLazy>
                          <div t0DrawerHeader>
                            <h2 t0DrawerTitle>Third Drawer</h2>
                            <p t0DrawerDescription>Two drawers are stacked behind this one.</p>
                          </div>
                          <div class="flex-1 p-4">
                            <div
                              class="bg-muted group-data-[swipe-axis=x]/drawer-popup:size-full group-data-[swipe-axis=y]/drawer-popup:aspect-video group-data-[swipe-axis=y]/drawer-popup:w-full"
                            ></div>
                          </div>
                          <div t0DrawerFooter>
                            <ng-container t0Drawer [showSwipeHandle]="isMobile()" [side]="side()">
                              <button t0DrawerTrigger variant="outline">Open Fourth Drawer</button>
                              <div t0DrawerBackdrop></div>
                              <div t0DrawerContent>
                                <ng-container *t0PopupLazy>
                                  <div t0DrawerHeader>
                                    <h2 t0DrawerTitle>Fourth Drawer</h2>
                                    <p t0DrawerDescription>This is the frontmost drawer in the stack.</p>
                                  </div>
                                  <div class="flex-1 p-4">
                                    <div
                                      class="bg-muted group-data-[swipe-axis=x]/drawer-popup:size-full group-data-[swipe-axis=y]/drawer-popup:aspect-video group-data-[swipe-axis=y]/drawer-popup:w-full"
                                    ></div>
                                  </div>
                                  <div t0DrawerFooter>
                                    <button t0DrawerClose variant="outline">Close</button>
                                  </div>
                                </ng-container>
                              </div>
                            </ng-container>
                            <button t0DrawerClose variant="outline">Close</button>
                          </div>
                        </ng-container>
                      </div>
                    </ng-container>
                    <button t0DrawerClose variant="outline">Close</button>
                  </div>
                </ng-container>
              </div>
            </ng-container>
            <button t0DrawerClose variant="outline">Close</button>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class DrawerNestedDemo {
  protected readonly isMobile = injectIsMobile();
  protected readonly side = computed(() => (this.isMobile() ? 'bottom' : 'right'));
}

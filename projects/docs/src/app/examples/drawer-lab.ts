import { Component } from '@angular/core';
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHandle,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer/drawer';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';

@Component({
  selector: 'docs-drawer-lab',
  imports: [
    Drawer,
    DrawerBackdrop,
    DrawerClose,
    DrawerContent,
    DrawerDescription,
    DrawerFooter,
    DrawerHandle,
    DrawerHeader,
    DrawerTitle,
    DrawerTrigger,
    Field,
    FieldLabel,
    Input,
  ],
  template: `
    <div class="flex flex-wrap gap-3">
      @for (edge of edges; track edge.side) {
        <ng-container t0Drawer [side]="edge.side">
          <button t0DrawerTrigger variant="outline">{{ edge.trigger }}</button>
          <div t0DrawerBackdrop></div>
          <div t0DrawerContent>
            <div t0DrawerHeader>
              <h2 t0DrawerTitle>{{ edge.title }}</h2>
              <p t0DrawerDescription>{{ edge.description }}</p>
            </div>
            <div t0DrawerFooter>
              <button t0DrawerClose variant="outline">Close</button>
            </div>
          </div>
        </ng-container>
      }

      <ng-container t0Drawer showSwipeHandle>
        <button t0DrawerTrigger variant="outline">Swipe handle</button>
        <div t0DrawerBackdrop></div>
        <div t0DrawerContent>
          <div t0DrawerHeader>
            <h2 t0DrawerTitle>Share this page</h2>
            <p t0DrawerDescription>Drag the bar down to put the sheet away.</p>
          </div>
          <div t0DrawerFooter>
            <button t0DrawerClose variant="default">Copy link</button>
            <button t0DrawerClose variant="outline">Cancel</button>
          </div>
        </div>
      </ng-container>

      <ng-container t0Drawer showSwipeHandle side="left">
        <button t0DrawerTrigger variant="outline">Side handle</button>
        <div t0DrawerBackdrop></div>
        <div t0DrawerContent>
          <div t0DrawerHeader>
            <h2 t0DrawerTitle>Sections</h2>
            <p t0DrawerDescription>The bar sits on the edge the panel swipes away from.</p>
          </div>
          <div t0DrawerFooter>
            <button t0DrawerClose variant="outline">Done</button>
          </div>
        </div>
      </ng-container>

      <ng-container t0Drawer showSwipeHandle [snapPoints]="[0.25, 0.5, 1]" [defaultSnapPoint]="0.5">
        <button t0DrawerTrigger variant="outline">Snap points</button>
        <div t0DrawerBackdrop></div>
        <div t0DrawerContent class="h-[calc(100dvh-3rem)]">
          <div t0DrawerHeader>
            <h2 t0DrawerTitle>Places nearby</h2>
            <p t0DrawerDescription>Drag the sheet, or press the bar, to see more.</p>
          </div>
          <ul class="flex-1 overflow-y-auto p-4 text-sm">
            @for (place of places; track place) {
              <li class="border-b py-2">{{ place }}</li>
            }
          </ul>
        </div>
      </ng-container>

      <ng-container t0Drawer [modal]="false" [snapPoints]="[0.3, 0.8]">
        <button t0DrawerTrigger variant="outline">Beside the page</button>
        <div t0DrawerContent>
          <button t0DrawerHandle aria-label="Resize the directions"></button>
          <div t0DrawerHeader>
            <h2 t0DrawerTitle>Directions</h2>
            <p t0DrawerDescription>The page behind stays usable, so there is no backdrop.</p>
          </div>
          <div t0DrawerFooter>
            <button t0DrawerClose variant="outline">Hide directions</button>
          </div>
        </div>
      </ng-container>

      <ng-container t0Drawer [dismissible]="false">
        <button t0DrawerTrigger variant="outline">Not dismissible</button>
        <div t0DrawerBackdrop></div>
        <div t0DrawerContent>
          <div t0DrawerHeader>
            <h2 t0DrawerTitle>Write a post</h2>
            <p t0DrawerDescription>Escape, a swipe and a press outside leave this open.</p>
          </div>
          <div t0Field class="p-4">
            <label t0FieldLabel>Post</label>
            <input t0Input value="Shipping the drawer today." />
          </div>
          <div t0DrawerFooter>
            <button t0DrawerClose value="post" variant="default">Publish</button>
            <button t0DrawerClose variant="outline">Discard</button>
          </div>
        </div>
      </ng-container>

      <ng-container t0Drawer>
        <button t0DrawerTrigger variant="outline">Nested</button>
        <div t0DrawerBackdrop></div>
        <div t0DrawerContent>
          <div t0DrawerHeader>
            <h2 t0DrawerTitle>Account</h2>
            <p t0DrawerDescription>Manage how you sign in.</p>
          </div>
          <div t0DrawerFooter>
            <ng-container t0Drawer>
              <button t0DrawerTrigger variant="default">Change password</button>
              <div t0DrawerBackdrop></div>
              <div t0DrawerContent>
                <div t0DrawerHeader>
                  <h2 t0DrawerTitle>New password</h2>
                  <p t0DrawerDescription>Use at least 12 characters.</p>
                </div>
                <div t0DrawerFooter>
                  <button t0DrawerClose variant="default">Update</button>
                </div>
              </div>
            </ng-container>
            <button t0DrawerClose variant="outline">Leave account</button>
          </div>
        </div>
      </ng-container>

      <ng-container t0Drawer>
        <button t0DrawerTrigger variant="outline">Custom classes</button>
        <div t0DrawerBackdrop class="bg-black/40"></div>
        <div t0DrawerContent class="mx-auto data-[swipe-axis=y]:max-w-md">
          <div t0DrawerHeader class="md:text-center">
            <h2 t0DrawerTitle class="text-lg">Move goal</h2>
            <p t0DrawerDescription>Set your daily activity goal.</p>
          </div>
          <div t0DrawerFooter class="flex-row justify-center">
            <button t0DrawerClose variant="default">Submit</button>
            <button t0DrawerClose variant="ghost">Not now</button>
          </div>
        </div>
      </ng-container>
    </div>
  `,
})
export class DrawerLab {
  protected readonly edges = [
    { side: 'bottom', trigger: 'From the bottom', title: 'Share', description: 'Send this page to your team.' },
    { side: 'top', trigger: 'From the top', title: 'Notifications', description: "You're all caught up." },
    { side: 'left', trigger: 'From the left', title: 'Menu', description: 'Jump to a section of the docs.' },
    { side: 'right', trigger: 'From the right', title: 'Cart', description: '2 items, $84.00.' },
  ] as const;
  protected readonly places = [
    'Blue Bottle Coffee',
    'Tartine Bakery',
    'Dolores Park',
    'Mission Dolores',
    'Ritual Coffee Roasters',
    'Bi-Rite Creamery',
    'Alamo Square',
    'The Castro Theatre',
  ];
}

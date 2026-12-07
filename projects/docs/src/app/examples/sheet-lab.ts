import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import {
  Sheet,
  SheetClose,
  SheetContent,
  SheetDescription,
  SheetFooter,
  SheetHeader,
  SheetBackdrop,
  SheetTitle,
  SheetTrigger,
  type SheetSide,
} from '@/components/ui/sheet/sheet';

@Component({
  selector: 'docs-sheet-lab',
  imports: [
    Button,
    Sheet,
    SheetClose,
    SheetContent,
    SheetDescription,
    SheetFooter,
    SheetHeader,
    SheetBackdrop,
    SheetTitle,
    SheetTrigger,
  ],
  template: `
    <div class="flex flex-wrap gap-2">
      @for (side of sides; track side) {
        <ng-container t0Sheet>
          <button t0SheetTrigger variant="outline" class="capitalize">{{ side }} sheet</button>
          <div t0SheetBackdrop></div>
          <div t0SheetContent [side]="side">
            <div t0SheetHeader>
              <h2 t0SheetTitle>Sheet on the {{ side }}</h2>
              <p t0SheetDescription>This panel slides in from the {{ side }} edge of the screen.</p>
            </div>
            <div t0SheetFooter>
              <button t0Button>Keep the {{ side }} panel</button>
              <button t0SheetClose variant="outline">Dismiss the {{ side }} panel</button>
            </div>
          </div>
        </ng-container>
      }
      <ng-container t0Sheet>
        <button t0SheetTrigger variant="outline">No corner button</button>
        <div t0SheetBackdrop></div>
        <div t0SheetContent [showCloseButton]="false">
          <div t0SheetHeader>
            <h2 t0SheetTitle>Without the corner button</h2>
            <p t0SheetDescription>Escape, the backdrop and the button below still close this panel.</p>
          </div>
          <div t0SheetFooter>
            <button t0SheetClose variant="outline">Done reading</button>
          </div>
        </div>
      </ng-container>
    </div>
  `,
})
export class SheetLab {
  protected readonly sides: readonly SheetSide[] = ['top', 'right', 'bottom', 'left'];
}

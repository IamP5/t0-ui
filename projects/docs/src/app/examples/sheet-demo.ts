import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Field, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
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
} from '@/components/ui/sheet/sheet';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-sheet-demo',
  imports: [
    Button,
    Field,
    FieldLabel,
    Input,
    PopupLazy,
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
    <ng-container t0Sheet>
      <button t0SheetTrigger variant="outline">Open</button>
      <div t0SheetBackdrop></div>
      <div t0SheetContent>
        <ng-container *t0PopupLazy>
          <div t0SheetHeader>
            <h2 t0SheetTitle>Edit profile</h2>
            <p t0SheetDescription>Make changes to your profile here. Click save when you're done.</p>
          </div>
          <div class="grid flex-1 auto-rows-min gap-6 px-4">
            <div t0Field>
              <label t0FieldLabel>Name</label>
              <input t0Input defaultValue="Pedro Duarte" />
            </div>
            <div t0Field>
              <label t0FieldLabel>Username</label>
              <input t0Input defaultValue="@peduarte" />
            </div>
          </div>
          <div t0SheetFooter>
            <button t0Button type="submit">Save changes</button>
            <button t0SheetClose variant="outline">Cancel</button>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class SheetDemo {}

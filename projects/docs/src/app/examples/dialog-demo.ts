import { Component } from '@angular/core';
import { PopupLazy } from '@/lib/popup';
import { Button } from '@/components/ui/button/button';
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
import { Field, FieldGroup } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { Label } from '@/components/ui/label/label';

@Component({
  selector: 'docs-dialog-demo',
  imports: [
    Button,
    Dialog,
    DialogBackdrop,
    DialogClose,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    Field,
    FieldGroup,
    Input,
    Label,
    PopupLazy,
  ],
  template: `
    <ng-container t0Dialog>
      <form>
        <button t0DialogTrigger variant="outline">Edit profile</button>
        <div t0DialogBackdrop></div>
        <div t0DialogContent class="sm:max-w-sm">
          <ng-container *t0PopupLazy>
            <div t0DialogHeader>
              <h2 t0DialogTitle>Edit profile</h2>
              <p t0DialogDescription>Make changes to your profile here. Click save when you're done.</p>
            </div>
            <div t0FieldGroup>
              <div t0Field>
                <label t0Label for="name-1">Name</label>
                <input t0Input id="name-1" name="name" defaultValue="Pedro Duarte" />
              </div>
              <div t0Field>
                <label t0Label for="username-1">Username</label>
                <input t0Input id="username-1" name="username" defaultValue="@peduarte" />
              </div>
            </div>
            <div t0DialogFooter>
              <button t0DialogClose variant="outline">Cancel</button>
              <button t0Button type="submit">Save changes</button>
            </div>
          </ng-container>
        </div>
      </form>
    </ng-container>
  `,
})
export class DialogDemo {}

import { Component } from '@angular/core';
import { PopupLazy } from '@/lib/popup';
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
import { Field, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';

@Component({
  selector: 'docs-dialog-demo',
  imports: [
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
    FieldLabel,
    Input,
    PopupLazy,
  ],
  template: `
    <ng-container t0Dialog>
      <button t0DialogTrigger variant="outline">Edit profile</button>
      <div t0DialogBackdrop></div>
      <div t0DialogContent class="sm:max-w-md">
        <ng-container *t0PopupLazy>
          <div t0DialogHeader>
            <h2 t0DialogTitle>Edit profile</h2>
            <p t0DialogDescription>Make changes to your profile. Save when you're done.</p>
          </div>
          <div t0Field>
            <label t0FieldLabel>Name</label>
            <input t0Input defaultValue="Ada Lovelace" />
          </div>
          <div t0DialogFooter>
            <button t0DialogClose variant="outline">Cancel</button>
            <button t0DialogClose value="save" variant="default">Save changes</button>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class DialogDemo {}

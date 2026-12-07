import { Component } from '@angular/core';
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
  selector: 'docs-dialog-lab',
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
  ],
  template: `
    <ng-container t0Dialog>
      <button t0DialogTrigger variant="outline" class="w-fit">Rename project</button>
      <div t0DialogBackdrop></div>
      <div t0DialogContent class="sm:max-w-md">
        <div t0DialogHeader>
          <h2 t0DialogTitle>Rename project</h2>
          <p t0DialogDescription>The new name shows everywhere at once.</p>
        </div>
        <div t0Field>
          <label t0FieldLabel>Name</label>
          <input t0Input value="Ada Lovelace" />
        </div>
        <div t0DialogFooter>
          <button t0DialogClose variant="outline">Cancel</button>
          <button t0DialogClose value="save" variant="default">Save changes</button>
        </div>
      </div>
    </ng-container>
  `,
})
export class DialogLab {}

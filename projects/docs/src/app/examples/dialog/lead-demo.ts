import { Component } from '@angular/core';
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
import { PopupLazy } from '@/lib/popup';

// The form sits inside the content: ui-sdk warns about a dialog rendered inside a form.
@Component({
  selector: 'docs-dialog-lead-demo',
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
      <button t0DialogTrigger variant="outline">Open Dialog</button>
      <div t0DialogBackdrop></div>
      <div t0DialogContent class="sm:max-w-sm">
        <form *t0PopupLazy class="contents" (submit)="$event.preventDefault()">
          <div t0DialogHeader>
            <h2 t0DialogTitle>Edit profile</h2>
            <p t0DialogDescription>Make changes to your profile here. Click save when you're done.</p>
          </div>
          <div t0FieldGroup>
            <div t0Field>
              <label t0Label for="dialog-lead-name">Name</label>
              <input t0Input id="dialog-lead-name" name="name" defaultValue="Pedro Duarte" />
            </div>
            <div t0Field>
              <label t0Label for="dialog-lead-username">Username</label>
              <input t0Input id="dialog-lead-username" name="username" defaultValue="@peduarte" />
            </div>
          </div>
          <div t0DialogFooter>
            <button t0DialogClose variant="outline">Cancel</button>
            <button t0Button type="submit">Save changes</button>
          </div>
        </form>
      </div>
    </ng-container>
  `,
})
export class DialogLeadDemo {}

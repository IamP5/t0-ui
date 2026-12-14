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
import { Field, FieldGroup, FieldLabel } from '@/components/ui/field/field';
import { Input } from '@/components/ui/input/input';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 'docs-dialog-nested-demo',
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
    FieldGroup,
    FieldLabel,
    Input,
    PopupLazy,
  ],
  template: `
    <ng-container t0Dialog>
      <button t0DialogTrigger variant="outline">Account</button>
      <div t0DialogBackdrop></div>
      <div t0DialogContent>
        <ng-container *t0PopupLazy>
          <div t0DialogHeader>
            <h2 t0DialogTitle>Account</h2>
            <p t0DialogDescription>Your name and how you sign in.</p>
          </div>
          <div t0FieldGroup>
            <div t0Field>
              <label t0FieldLabel>Name</label>
              <input t0Input defaultValue="Pedro Duarte" />
            </div>
            <div t0Field>
              <label t0FieldLabel>Email</label>
              <input t0Input type="email" defaultValue="pedro@example.com" />
            </div>
          </div>
          <div t0DialogFooter>
            <ng-container t0Dialog>
              <button t0DialogTrigger variant="outline">Change password</button>
              <div t0DialogBackdrop></div>
              <div t0DialogContent>
                <ng-container *t0PopupLazy>
                  <div t0DialogHeader>
                    <h2 t0DialogTitle>Change password</h2>
                    <p t0DialogDescription>Use at least 12 characters.</p>
                  </div>
                  <div t0Field>
                    <label t0FieldLabel>New password</label>
                    <input t0Input type="password" autocomplete="new-password" />
                  </div>
                  <div t0DialogFooter>
                    <button t0DialogClose variant="outline">Cancel</button>
                    <button t0DialogClose variant="default">Update password</button>
                  </div>
                </ng-container>
              </div>
            </ng-container>
            <button t0DialogClose variant="default">Done</button>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class DialogNestedDemo {}

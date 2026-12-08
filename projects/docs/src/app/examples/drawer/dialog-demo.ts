import { Component, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog/dialog';
import {
  Drawer,
  DrawerBackdrop,
  DrawerContent,
  DrawerDescription,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from '@/components/ui/drawer/drawer';
import { Input } from '@/components/ui/input/input';
import { Label } from '@/components/ui/label/label';
import { PopupLazy } from '@/lib/popup';
import { injectIsMobile } from '@/lib/use-mobile';

@Component({
  selector: 'form[docsDrawerProfileForm]',
  imports: [Button, Input, Label],
  host: { class: 'grid items-start gap-6', '(submit)': '$event.preventDefault()' },
  template: `
    <div class="grid gap-3">
      <label t0Label for="email">Email</label>
      <input t0Input type="email" id="email" defaultValue="shadcn@example.com" />
    </div>
    <div class="grid gap-3">
      <label t0Label for="username">Username</label>
      <input t0Input id="username" defaultValue="@shadcn" />
    </div>
    <button t0Button type="submit">Save changes</button>
  `,
})
class ProfileForm {}

@Component({
  selector: 'docs-drawer-dialog-demo',
  imports: [
    Dialog,
    DialogBackdrop,
    DialogContent,
    DialogDescription,
    DialogHeader,
    DialogTitle,
    DialogTrigger,
    Drawer,
    DrawerBackdrop,
    DrawerContent,
    DrawerDescription,
    DrawerHeader,
    DrawerTitle,
    DrawerTrigger,
    PopupLazy,
    ProfileForm,
  ],
  template: `
    @if (isMobile()) {
      <ng-container t0Drawer [(open)]="open">
        <button t0DrawerTrigger variant="outline">Edit Profile</button>
        <div t0DrawerBackdrop></div>
        <div t0DrawerContent>
          <ng-container *t0PopupLazy>
            <div t0DrawerHeader>
              <h2 t0DrawerTitle>Edit profile</h2>
              <p t0DrawerDescription>Make changes to your profile here. Click save when you're done.</p>
            </div>
            <form docsDrawerProfileForm class="p-4"></form>
          </ng-container>
        </div>
      </ng-container>
    } @else {
      <ng-container t0Dialog [(open)]="open">
        <button t0DialogTrigger variant="outline">Edit Profile</button>
        <div t0DialogBackdrop></div>
        <div t0DialogContent class="sm:max-w-[425px]">
          <ng-container *t0PopupLazy>
            <div t0DialogHeader>
              <h2 t0DialogTitle>Edit profile</h2>
              <p t0DialogDescription>Make changes to your profile here. Click save when you're done.</p>
            </div>
            <form docsDrawerProfileForm></form>
          </ng-container>
        </div>
      </ng-container>
    }
  `,
})
export class DrawerDialogDemo {
  protected readonly isMobile = injectIsMobile();
  protected readonly open = signal(false);
}

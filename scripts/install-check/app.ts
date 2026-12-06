import { Component } from '@angular/core';
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from '@/app/components/ui/accordion/accordion';
import { Button } from '@/app/components/ui/button/button';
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
} from '@/app/components/ui/dialog/dialog';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/app/components/ui/tabs/tabs';

@Component({
  selector: 'app-root',
  imports: [
    Accordion,
    AccordionHeader,
    AccordionItem,
    AccordionPanel,
    AccordionTrigger,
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
    Tabs,
    TabsList,
    TabsPanel,
    TabsTab,
  ],
  template: `
    <main class="mx-auto flex max-w-xl flex-col gap-8 p-8">
      <button t0Button variant="outline">Outline button</button>

      <ng-container t0Dialog>
        <button t0DialogTrigger variant="outline">Edit profile</button>
        <div t0DialogBackdrop></div>
        <div t0DialogContent>
          <div t0DialogHeader>
            <h2 t0DialogTitle>Edit profile</h2>
            <p t0DialogDescription>Save when you are done.</p>
          </div>
          <div t0DialogFooter>
            <button t0DialogClose variant="outline">Cancel</button>
          </div>
        </div>
      </ng-container>

      <div t0Tabs defaultValue="account">
        <div t0TabsList aria-label="Account settings">
          <button t0TabsTab value="account">Account</button>
          <button t0TabsTab value="password">Password</button>
        </div>
        <div t0TabsPanel value="account">Manage your profile.</div>
        <div t0TabsPanel value="password">Choose a new password.</div>
      </div>

      <div t0Accordion aria-label="Questions" [defaultValue]="['shipping']">
        <div t0AccordionItem value="shipping">
          <h3 t0AccordionHeader><button t0AccordionTrigger>Shipping</button></h3>
          <div t0AccordionPanel>Ships in two days.</div>
        </div>
      </div>

      <article class="typeset"><p>Prose styled by typeset.css.</p></article>
    </main>
  `,
})
export class App {}

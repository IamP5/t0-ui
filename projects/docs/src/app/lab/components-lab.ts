import { Component } from '@angular/core';
import {
  Accordion,
  AccordionHeader,
  AccordionItem,
  AccordionPanel,
  AccordionTrigger,
} from '@/components/ui/accordion/accordion';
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
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/ui/tabs/tabs';

@Component({
  selector: 'app-components-lab',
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
    <div class="flex flex-col gap-12">
      <h1 class="text-2xl font-semibold">Components lab</h1>

      <section class="flex flex-col gap-4">
        <h2 class="text-lg font-medium">Button</h2>
        @for (size of sizes; track size) {
          <div class="flex flex-wrap items-center gap-2">
            @for (variant of variants; track variant) {
              <button t0Button [variant]="variant" [size]="size">{{ variant }} {{ size }}</button>
            }
          </div>
        }
        <div class="flex flex-wrap items-center gap-2">
          @for (size of iconSizes; track size) {
            <button t0Button variant="outline" [size]="size" [attr.aria-label]="'Add, ' + size">
              <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true">
                <path d="M12 5v14M5 12h14" />
              </svg>
            </button>
          }
          <a t0Button variant="link" href="#tabs">Link to tabs</a>
          <button t0Button disabled>Disabled</button>
          <button t0Button variant="secondary" pendingAnnouncement="Saving" (action)="$event.waitUntil(wait(1500))">
            <span data-show="idle">Save</span>
            <span data-show="pending">Saving…</span>
          </button>
        </div>
      </section>

      <section class="flex flex-col gap-4">
        <h2 class="text-lg font-medium">Dialog</h2>
        <ng-container t0Dialog>
          <button t0DialogTrigger variant="outline" class="w-fit">
            Edit profile
          </button>
          <div t0DialogBackdrop></div>
          <div t0DialogContent class="sm:max-w-md">
            <div t0DialogHeader>
              <h2 t0DialogTitle>Edit profile</h2>
              <p t0DialogDescription>Make changes to your profile. Save when you're done.</p>
            </div>
            <label class="flex flex-col gap-1.5 text-sm">
              Name
              <input class="h-8 rounded-lg border bg-transparent px-2.5" value="Ada Lovelace" />
            </label>
            <div t0DialogFooter>
              <button t0DialogClose variant="outline">Cancel</button>
              <button t0DialogClose value="save" variant="default">Save changes</button>
            </div>
          </div>
        </ng-container>
      </section>

      <section id="tabs" class="flex flex-col gap-4">
        <h2 class="text-lg font-medium">Tabs</h2>
        @for (variant of tabsVariants; track variant) {
          <div t0Tabs defaultValue="account">
            <div t0TabsList [variant]="variant" [attr.aria-label]="'Account settings, ' + variant">
              <button t0TabsTab value="account">Account</button>
              <button t0TabsTab value="password">Password</button>
              <button t0TabsTab value="billing" disabled>Billing</button>
            </div>
            <div t0TabsPanel value="account">Manage your profile and email.</div>
            <div t0TabsPanel value="password">Choose a new password.</div>
            <div t0TabsPanel value="billing">Update your card.</div>
          </div>
        }
        <div t0Tabs defaultValue="music" orientation="vertical">
          <div t0TabsList aria-label="Library">
            <button t0TabsTab value="music">Music</button>
            <button t0TabsTab value="podcasts">Podcasts</button>
            <button t0TabsTab value="audiobooks">Audiobooks</button>
          </div>
          <div t0TabsPanel value="music">312 songs in 24 albums.</div>
          <div t0TabsPanel value="podcasts">8 shows you follow.</div>
          <div t0TabsPanel value="audiobooks">2 books in progress.</div>
        </div>
      </section>

      <section class="flex flex-col gap-4">
        <h2 class="text-lg font-medium">Accordion</h2>
        <div t0Accordion aria-label="Questions" [defaultValue]="['shipping']" class="max-w-lg">
          @for (item of faq; track item.value) {
            <div t0AccordionItem [value]="item.value">
              <h3 t0AccordionHeader>
                <button t0AccordionTrigger>{{ item.question }}</button>
              </h3>
              <div t0AccordionPanel>
                <p>{{ item.answer }}</p>
              </div>
            </div>
          }
        </div>
      </section>
    </div>
  `,
})
export class ComponentsLab {
  protected readonly variants = ['default', 'secondary', 'outline', 'ghost', 'destructive', 'link'] as const;
  protected readonly sizes = ['xs', 'sm', 'default', 'lg'] as const;
  protected readonly iconSizes = ['icon-xs', 'icon-sm', 'icon', 'icon-lg'] as const;
  protected readonly tabsVariants = ['default', 'line'] as const;
  protected readonly faq = [
    {
      value: 'shipping',
      question: 'What are your shipping options?',
      answer: 'Standard, express and overnight. Every order ships with tracking.',
    },
    {
      value: 'returns',
      question: 'What is your return policy?',
      answer: 'Return any unused item within 30 days for a full refund.',
    },
    {
      value: 'support',
      question: 'How can I reach support?',
      answer: 'Write to us by email or chat. We answer within a day.',
    },
  ];

  protected wait(ms: number): Promise<void> {
    return new Promise((resolve) => setTimeout(resolve, ms));
  }
}

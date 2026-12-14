import { Component } from '@angular/core';
import { LucideAppWindow, LucideCode } from '@lucide/angular';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/ui/tabs/tabs';

@Component({
  selector: 'docs-tabs-lab',
  imports: [LucideAppWindow, LucideCode, Tabs, TabsList, TabsPanel, TabsTab],
  template: `
    <div class="flex flex-col gap-6">
      @for (orientation of orientations; track orientation) {
        @for (variant of variants; track variant) {
          <div t0Tabs defaultValue="account" [orientation]="orientation">
            <div t0TabsList [variant]="variant" [attr.aria-label]="'Account settings, ' + variant + ', ' + orientation">
              <button t0TabsTab value="account">Account</button>
              <button t0TabsTab value="password">Password</button>
              <button t0TabsTab value="billing" disabled>Billing</button>
            </div>
            <div t0TabsPanel value="account">Manage your profile and email.</div>
            <div t0TabsPanel value="password">Choose a new password.</div>
            <div t0TabsPanel value="billing">Update your card.</div>
          </div>
        }
      }
      @for (variant of variants; track variant) {
        <div t0Tabs defaultValue="preview">
          <div t0TabsList [variant]="variant" [attr.aria-label]="'View, ' + variant">
            <button t0TabsTab value="preview"><svg lucideAppWindow data-icon="inline-start" />Preview</button>
            <button t0TabsTab value="code">Code<svg lucideCode data-icon="inline-end" /></button>
          </div>
          <div t0TabsPanel value="preview">The rendered component.</div>
          <div t0TabsPanel value="code">The source of the component.</div>
        </div>
      }
      <div t0Tabs defaultValue="preview">
        <div t0TabsList aria-label="View, crossfade">
          <button t0TabsTab value="preview">Preview</button>
          <button t0TabsTab value="code">Code</button>
        </div>
        <div class="grid *:[grid-area:1/1]">
          <div t0TabsPanel value="preview" class="data-ending-style:block!">The rendered component.</div>
          <div t0TabsPanel value="code" class="data-ending-style:block!">The source of the component.</div>
        </div>
      </div>
    </div>
  `,
})
export class TabsLab {
  protected readonly variants = ['default', 'line'] as const;
  protected readonly orientations = ['horizontal', 'vertical'] as const;
}

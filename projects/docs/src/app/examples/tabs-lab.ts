import { Component } from '@angular/core';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/ui/tabs/tabs';

@Component({
  selector: 'docs-tabs-lab',
  imports: [Tabs, TabsList, TabsPanel, TabsTab],
  template: `
    <div class="flex flex-col gap-6">
      @for (variant of variants; track variant) {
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
    </div>
  `,
})
export class TabsLab {
  protected readonly variants = ['default', 'line'] as const;
}

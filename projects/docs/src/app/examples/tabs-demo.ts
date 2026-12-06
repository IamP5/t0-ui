import { Component } from '@angular/core';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/ui/tabs/tabs';

@Component({
  selector: 'docs-tabs-demo',
  imports: [Tabs, TabsList, TabsPanel, TabsTab],
  template: `
    <div t0Tabs defaultValue="account" class="w-full max-w-md">
      <div t0TabsList aria-label="Account settings">
        <button t0TabsTab value="account">Account</button>
        <button t0TabsTab value="password">Password</button>
      </div>
      <div t0TabsPanel value="account">Manage your profile and email.</div>
      <div t0TabsPanel value="password">Choose a new password.</div>
    </div>
  `,
})
export class TabsDemo {}

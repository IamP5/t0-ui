import { Component } from '@angular/core';
import { Tabs, TabsList, TabsTab } from '@/components/ui/tabs/tabs';

@Component({
  selector: 'docs-tabs-vertical-demo',
  imports: [Tabs, TabsList, TabsTab],
  template: `
    <div t0Tabs defaultValue="account" orientation="vertical">
      <div t0TabsList aria-label="Settings sections">
        <button t0TabsTab value="account">Account</button>
        <button t0TabsTab value="password">Password</button>
        <button t0TabsTab value="notifications">Notifications</button>
      </div>
    </div>
  `,
})
export class TabsVerticalDemo {}

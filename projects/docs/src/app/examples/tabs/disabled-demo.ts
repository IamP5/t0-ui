import { Component } from '@angular/core';
import { Tabs, TabsList, TabsTab } from '@/components/ui/tabs/tabs';

@Component({
  selector: 'docs-tabs-disabled-demo',
  imports: [Tabs, TabsList, TabsTab],
  template: `
    <div t0Tabs defaultValue="home">
      <div t0TabsList aria-label="Site sections">
        <button t0TabsTab value="home">Home</button>
        <button t0TabsTab value="settings" disabled>Disabled</button>
      </div>
    </div>
  `,
})
export class TabsDisabledDemo {}

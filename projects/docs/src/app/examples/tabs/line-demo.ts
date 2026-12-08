import { Component } from '@angular/core';
import { Tabs, TabsList, TabsTab } from '@/components/ui/tabs/tabs';

@Component({
  selector: 'docs-tabs-line-demo',
  imports: [Tabs, TabsList, TabsTab],
  template: `
    <div t0Tabs defaultValue="overview">
      <div t0TabsList variant="line" aria-label="Dashboard sections">
        <button t0TabsTab value="overview">Overview</button>
        <button t0TabsTab value="analytics">Analytics</button>
        <button t0TabsTab value="reports">Reports</button>
      </div>
    </div>
  `,
})
export class TabsLineDemo {}

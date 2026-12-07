import { Component } from '@angular/core';
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from '@/components/ui/card/card';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/ui/tabs/tabs';

@Component({
  selector: 'docs-tabs-demo',
  imports: [Card, CardContent, CardDescription, CardHeader, CardTitle, Tabs, TabsList, TabsPanel, TabsTab],
  template: `
    <div t0Tabs defaultValue="overview" class="w-full max-w-[400px]">
      <div t0TabsList aria-label="Project">
        <button t0TabsTab value="overview">Overview</button>
        <button t0TabsTab value="analytics">Analytics</button>
        <button t0TabsTab value="reports">Reports</button>
      </div>
      <div t0TabsPanel value="overview">
        <div t0Card>
          <div t0CardHeader>
            <div t0CardTitle>Overview</div>
            <div t0CardDescription>View your key metrics and recent project activity.</div>
          </div>
          <div t0CardContent class="text-sm text-muted-foreground">
            You have 12 active projects and 3 pending tasks.
          </div>
        </div>
      </div>
      <div t0TabsPanel value="analytics">
        <div t0Card>
          <div t0CardHeader>
            <div t0CardTitle>Analytics</div>
            <div t0CardDescription>Track performance and user engagement metrics.</div>
          </div>
          <div t0CardContent class="text-sm text-muted-foreground">
            Page views are up 25% compared to last month.
          </div>
        </div>
      </div>
      <div t0TabsPanel value="reports">
        <div t0Card>
          <div t0CardHeader>
            <div t0CardTitle>Reports</div>
            <div t0CardDescription>Generate and download your detailed reports.</div>
          </div>
          <div t0CardContent class="text-sm text-muted-foreground">
            You have 5 reports ready and available to export.
          </div>
        </div>
      </div>
    </div>
  `,
})
export class TabsDemo {}

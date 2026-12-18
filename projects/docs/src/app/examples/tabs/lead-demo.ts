import { Component } from '@angular/core';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card/card';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/ui/tabs/tabs';

// Upstream's tabs-demo, with its four tabs. The component's own tabs-demo.ts keeps three. Four tabs at the
// padding of a style are wider than a phone, so a tab takes less below sm.
@Component({
  selector: 'docs-tabs-lead-demo',
  imports: [Card, CardContent, CardDescription, CardHeader, CardTitle, Tabs, TabsList, TabsPanel, TabsTab],
  template: `
    <div t0Tabs defaultValue="overview" class="w-full max-w-[400px]">
      <div t0TabsList aria-label="Project sections">
        @for (tab of tabs; track tab.value) {
          <button t0TabsTab [value]="tab.value" class="max-sm:px-1.5">{{ tab.title }}</button>
        }
      </div>
      @for (tab of tabs; track tab.value) {
        <div t0TabsPanel [value]="tab.value">
          <div t0Card>
            <div t0CardHeader>
              <div t0CardTitle>{{ tab.title }}</div>
              <div t0CardDescription>{{ tab.description }}</div>
            </div>
            <div t0CardContent class="text-sm text-muted-foreground">{{ tab.content }}</div>
          </div>
        </div>
      }
    </div>
  `,
})
export class TabsLeadDemo {
  protected readonly tabs = [
    {
      value: 'overview',
      title: 'Overview',
      description: 'View your key metrics and recent project activity. Track progress across all your active projects.',
      content: 'You have 12 active projects and 3 pending tasks.',
    },
    {
      value: 'analytics',
      title: 'Analytics',
      description: 'Track performance and user engagement metrics. Monitor trends and identify growth opportunities.',
      content: 'Page views are up 25% compared to last month.',
    },
    {
      value: 'reports',
      title: 'Reports',
      description: 'Generate and download your detailed reports. Export data in multiple formats for analysis.',
      content: 'You have 5 reports ready and available to export.',
    },
    {
      value: 'settings',
      title: 'Settings',
      description: 'Manage your account preferences and options. Customize your experience to fit your needs.',
      content: 'Configure notifications, security, and themes.',
    },
  ];
}

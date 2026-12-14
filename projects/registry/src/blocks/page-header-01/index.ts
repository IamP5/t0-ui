import { Component } from '@angular/core';
import { Badge } from '@/components/ui/badge/badge';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/ui/tabs/tabs';
import { FileList } from './components/file-list';
import { IssueList } from './components/issue-list';
import { Overview } from './components/overview';
import { PageHeader } from './components/page-header';

@Component({
  selector: 't0-page-header-01',
  imports: [Badge, FileList, IssueList, Overview, PageHeader, Tabs, TabsList, TabsPanel, TabsTab],
  host: { class: 'block min-h-svh w-full' },
  template: `
    <div t0Tabs defaultValue="overview" class="gap-0">
      <header class="border-b">
        <div class="mx-auto flex w-full max-w-5xl flex-col gap-4 px-4 pt-6 md:px-6">
          <t0-page-header />
          <!-- One pixel over the border, so the line of the chosen tab lies on it. -->
          <div class="-mx-1 -mb-px overflow-x-auto overflow-y-hidden scrollbar-none px-1 pt-1">
            <div t0TabsList variant="line" aria-label="Project" class="justify-start gap-2 px-0">
              <button t0TabsTab value="overview" class="flex-none">Overview</button>
              <button t0TabsTab value="issues" class="flex-none">Issues <span t0Badge variant="secondary">4</span></button>
              <button t0TabsTab value="files" class="flex-none">Files</button>
            </div>
          </div>
        </div>
      </header>
      <main class="mx-auto w-full max-w-5xl px-4 py-6 md:px-6">
        <div t0TabsPanel value="overview"><t0-overview /></div>
        <div t0TabsPanel value="issues"><t0-issue-list /></div>
        <div t0TabsPanel value="files"><t0-file-list /></div>
      </main>
    </div>
  `,
})
export class PageHeader01 {}

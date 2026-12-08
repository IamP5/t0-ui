import { Component } from '@angular/core';
import { LucideAppWindow, LucideCode } from '@lucide/angular';
import { Tabs, TabsList, TabsTab } from '@/components/ui/tabs/tabs';

@Component({
  selector: 'docs-tabs-icons-demo',
  imports: [LucideAppWindow, LucideCode, Tabs, TabsList, TabsTab],
  template: `
    <div t0Tabs defaultValue="preview">
      <div t0TabsList aria-label="Component views">
        <button t0TabsTab value="preview">
          <svg lucideAppWindow />
          Preview
        </button>
        <button t0TabsTab value="code">
          <svg lucideCode />
          Code
        </button>
      </div>
    </div>
  `,
})
export class TabsIconsDemo {}

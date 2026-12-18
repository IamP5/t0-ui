import { Component } from '@angular/core';
import { LucideAppWindow, LucideCode, LucideEllipsis, LucideHouse, LucideSearch, LucideSettings } from '@lucide/angular';
import { Example, ExampleWrapper } from '@/components/example';
import {
  Menu,
  MenuContent,
  MenuHighlight,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import { Tabs, TabsList, TabsPanel, TabsTab } from '@/components/ui/tabs/tabs';
import { PopupLazy } from '@/lib/popup';

// shadcn names no tab list and repeats "Overview" in six of them. An agent selects a tab through
// its list, so each list takes an `aria-label` that no other list's words make up.
@Component({
  selector: 't0-tabs-example',
  imports: [
    Example,
    ExampleWrapper,
    LucideAppWindow,
    LucideCode,
    LucideEllipsis,
    LucideHouse,
    LucideSearch,
    LucideSettings,
    Menu,
    MenuContent,
    MenuHighlight,
    MenuItem,
    MenuSeparator,
    MenuTrigger,
    PopupLazy,
    Tabs,
    TabsList,
    TabsPanel,
    TabsTab,
  ],
  template: `
    <div t0ExampleWrapper>
      <div t0Example title="Basic">
        <div t0Tabs defaultValue="home">
          <div t0TabsList aria-label="Basic">
            <button t0TabsTab value="home">Home</button>
            <button t0TabsTab value="settings">Settings</button>
          </div>
        </div>
      </div>

      <div t0Example title="Line">
        <div t0Tabs defaultValue="overview">
          <div t0TabsList variant="line" aria-label="Line only">
            <button t0TabsTab value="overview">Overview</button>
            <button t0TabsTab value="analytics">Analytics</button>
            <button t0TabsTab value="reports">Reports</button>
          </div>
        </div>
      </div>

      <div t0Example title="Variants Alignment">
        <div class="flex gap-4">
          <div t0Tabs defaultValue="overview">
            <div t0TabsList aria-label="Alignment, default">
              <button t0TabsTab value="overview">Overview</button>
              <button t0TabsTab value="analytics">Analytics</button>
            </div>
          </div>
          <div t0Tabs defaultValue="overview">
            <div t0TabsList variant="line" aria-label="Alignment, line">
              <button t0TabsTab value="overview">Overview</button>
              <button t0TabsTab value="analytics">Analytics</button>
            </div>
          </div>
        </div>
      </div>

      <div t0Example title="Disabled">
        <div t0Tabs defaultValue="home">
          <div t0TabsList aria-label="Disabled tab">
            <button t0TabsTab value="home">Home</button>
            <button t0TabsTab value="settings" disabled>Disabled</button>
          </div>
        </div>
      </div>

      <div t0Example title="With Icons">
        <div t0Tabs defaultValue="preview">
          <div t0TabsList aria-label="With icons">
            <button t0TabsTab value="preview"><svg lucideAppWindow />Preview</button>
            <button t0TabsTab value="code"><svg lucideCode />Code</button>
          </div>
        </div>
      </div>

      <div t0Example title="Icon Only">
        <div t0Tabs defaultValue="home">
          <div t0TabsList aria-label="Icon only">
            <button t0TabsTab value="home"><svg lucideHouse /><span class="sr-only">Home</span></button>
            <button t0TabsTab value="search"><svg lucideSearch /><span class="sr-only">Search</span></button>
            <button t0TabsTab value="settings"><svg lucideSettings /><span class="sr-only">Settings</span></button>
          </div>
        </div>
      </div>

      <div t0Example title="Multiple">
        <div t0Tabs defaultValue="overview">
          <div t0TabsList aria-label="Multiple">
            <button t0TabsTab value="overview">Overview</button>
            <button t0TabsTab value="analytics">Analytics</button>
            <button t0TabsTab value="reports">Reports</button>
            <button t0TabsTab value="settings">Settings</button>
          </div>
        </div>
      </div>

      <div t0Example title="With Content">
        <div t0Tabs defaultValue="account">
          <div t0TabsList aria-label="Default with content">
            <button t0TabsTab value="account">Account</button>
            <button t0TabsTab value="password">Password</button>
            <button t0TabsTab value="notifications">Notifications</button>
          </div>
          <div class="rounded-lg border p-4">
            <div t0TabsPanel value="account">Manage your account preferences and profile information.</div>
            <div t0TabsPanel value="password">Update your password to keep your account secure.</div>
            <div t0TabsPanel value="notifications">Configure how you receive notifications and alerts.</div>
          </div>
        </div>
      </div>

      <div t0Example title="Line With Content">
        <div t0Tabs defaultValue="account">
          <div t0TabsList variant="line" aria-label="Line with content">
            <button t0TabsTab value="account">Account</button>
            <button t0TabsTab value="password">Password</button>
            <button t0TabsTab value="notifications">Notifications</button>
          </div>
          <div class="rounded-lg border p-4">
            <div t0TabsPanel value="account">Manage your account preferences and profile information.</div>
            <div t0TabsPanel value="password">Update your password to keep your account secure.</div>
            <div t0TabsPanel value="notifications">Configure how you receive notifications and alerts.</div>
          </div>
        </div>
      </div>

      <div t0Example title="Line Disabled">
        <div t0Tabs defaultValue="overview">
          <div t0TabsList variant="line" aria-label="Line disabled">
            <button t0TabsTab value="overview">Overview</button>
            <button t0TabsTab value="analytics">Analytics</button>
            <button t0TabsTab value="reports" disabled>Reports</button>
          </div>
        </div>
      </div>

      <div t0Example title="With Dropdown">
        <div t0Tabs defaultValue="overview">
          <div class="flex items-center justify-between">
            <div t0TabsList aria-label="With dropdown">
              <button t0TabsTab value="overview">Overview</button>
              <button t0TabsTab value="analytics">Analytics</button>
              <button t0TabsTab value="reports">Reports</button>
            </div>
            <ng-container t0Menu presentation="auto">
              <button t0MenuTrigger variant="ghost" size="icon" class="size-8">
                <svg lucideEllipsis />
                <span class="sr-only">More options</span>
              </button>
              <div t0MenuContent align="end">
                <ng-container *t0PopupLazy>
                  <span t0MenuHighlight></span>
                  <div t0MenuItem>Settings</div>
                  <div t0MenuItem>Export</div>
                  <div t0MenuSeparator></div>
                  <div t0MenuItem>Archive</div>
                </ng-container>
              </div>
            </ng-container>
          </div>

          <div class="rounded-lg border p-4">
            <div t0TabsPanel value="overview">View your dashboard metrics and key performance indicators.</div>
            <div t0TabsPanel value="analytics">Detailed analytics and insights about your data.</div>
            <div t0TabsPanel value="reports">Generate and view custom reports.</div>
          </div>
        </div>
      </div>

      <div t0Example title="Vertical">
        <div t0Tabs defaultValue="account" orientation="vertical">
          <div t0TabsList aria-label="Vertical">
            <button t0TabsTab value="account">Account</button>
            <button t0TabsTab value="password">Password</button>
            <button t0TabsTab value="notifications">Notifications</button>
          </div>
          <div class="rounded-lg border p-4">
            <div t0TabsPanel value="account">Manage your account preferences and profile information.</div>
            <div t0TabsPanel value="password">
              Update your password to keep your account secure. Use a strong password with a mix of letters, numbers, and symbols.
            </div>
            <div t0TabsPanel value="notifications">
              Configure how you receive notifications and alerts. Choose which types of notifications you want to receive and how you
              want to receive them.
            </div>
          </div>
        </div>
      </div>
    </div>
  `,
})
export class TabsExample {}

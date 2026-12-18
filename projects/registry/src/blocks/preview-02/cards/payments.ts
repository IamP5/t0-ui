import { Component } from '@angular/core';
import {
  LucideCalendar,
  LucideChevronRight,
  LucideDynamicIcon,
  LucideEllipsis,
  LucideGauge,
  LucideRefreshCw,
  LucideRepeat,
} from '@lucide/angular';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb/breadcrumb';
import { Card, CardContent, CardHeader } from '@/components/ui/card/card';
import {
  Menu,
  MenuContent,
  MenuGroup,
  MenuHighlight,
  MenuItem,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import { ItemContent, ItemDescription, ItemGroup, ItemLink, ItemMedia, ItemTitle } from '@/components/ui/item/item';
import { PopupLazy } from '@/lib/popup';

const PAYMENT_LINKS = [
  {
    title: 'Change transfer limit',
    description: 'Adjust how much you can send from your balance.',
    icon: LucideGauge,
  },
  { title: 'Scheduled transfers', description: 'Set up a transfer to send at a later date.', icon: LucideCalendar },
  { title: 'Direct Debits', description: 'Set up and manage regular payments.', icon: LucideRepeat },
  { title: 'Recurring card payments', description: 'Manage your repeated card transactions.', icon: LucideRefreshCw },
];

@Component({
  selector: 't0-payments',
  imports: [
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
    Card,
    CardContent,
    CardHeader,
    ItemContent,
    ItemDescription,
    ItemGroup,
    ItemLink,
    ItemMedia,
    ItemTitle,
    LucideChevronRight,
    LucideDynamicIcon,
    LucideEllipsis,
    Menu,
    MenuContent,
    MenuGroup,
    MenuHighlight,
    MenuItem,
    MenuTrigger,
    PopupLazy,
  ],
  template: `
    <div t0Card>
      <div t0CardHeader class="flex flex-col gap-3">
        <nav t0Breadcrumb>
          <ol t0BreadcrumbList>
            <li t0BreadcrumbItem>
              <a t0BreadcrumbLink href="#">Home</a>
            </li>
            <li t0BreadcrumbSeparator></li>
            <li t0BreadcrumbItem>
              <ng-container t0Menu presentation="auto">
                <button t0MenuTrigger size="icon-sm" variant="ghost">
                  <svg lucideEllipsis />
                  <span class="sr-only">Account options</span>
                </button>
                <div t0MenuContent align="start">
                  <ng-container *t0PopupLazy>
                    <span t0MenuHighlight></span>
                    <div t0MenuGroup>
                      <div t0MenuItem value="profile">Profile</div>
                      <div t0MenuItem value="statements">Statements</div>
                      <div t0MenuItem value="documents">Documents</div>
                    </div>
                  </ng-container>
                </div>
              </ng-container>
            </li>
            <li t0BreadcrumbSeparator></li>
            <li t0BreadcrumbItem>
              <span t0BreadcrumbPage>Payments</span>
            </li>
          </ol>
        </nav>
      </div>
      <div t0CardContent>
        <div t0ItemGroup>
          @for (link of links; track link.title) {
            <a t0ItemLink variant="muted" href="#">
              <div t0ItemMedia variant="icon">
                <svg [lucideIcon]="link.icon" />
              </div>
              <div t0ItemContent>
                <div t0ItemTitle>{{ link.title }}</div>
                <p t0ItemDescription>{{ link.description }}</p>
              </div>
              <svg lucideChevronRight class="size-4 shrink-0 text-muted-foreground" />
            </a>
          }
        </div>
      </div>
    </div>
  `,
})
export class Payments {
  protected readonly links = PAYMENT_LINKS;
}

import { Component } from '@angular/core';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '../../../create/generated/ui/breadcrumb/breadcrumb';
import { Card, CardContent, CardHeader } from '../../../create/generated/ui/card/card';
import { Menu, MenuContent, MenuGroup, MenuItem, MenuTrigger } from '../../../create/generated/ui/dropdown-menu/dropdown-menu';
import { ItemContent, ItemDescription, ItemGroup, ItemLink, ItemMedia, ItemTitle } from '../../../create/generated/ui/item/item';
import { PopupLazy } from '@/lib/popup';
import { LandingIcon, type LandingIconName } from './icons';

const LINKS: readonly { readonly title: string; readonly description: string; readonly icon: LandingIconName }[] = [
  { title: 'Change transfer limit', description: 'Adjust how much you can send from your balance.', icon: 'settings-01' },
  { title: 'Scheduled transfers', description: 'Set up a transfer to send at a later date.', icon: 'calendar-03' },
  { title: 'Recurring card payments', description: 'Manage your repeated card transactions.', icon: 'refresh' },
];

// Upstream's app/(app)/(root)/cards/payments.tsx.
@Component({
  selector: 'docs-landing-payments',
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
    LandingIcon,
    Menu,
    MenuContent,
    MenuGroup,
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
              <ng-container t0Menu>
                <button t0MenuTrigger size="icon-sm" variant="ghost" aria-label="Account options">
                  <svg landingIcon="more-horizontal-circle-01" />
                  <span class="sr-only">Account options</span>
                </button>
                <div t0MenuContent align="start">
                  <ng-container *t0PopupLazy>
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
            <div role="listitem" class="w-full">
              <a t0ItemLink variant="muted" href="#">
                <div t0ItemMedia variant="icon">
                  <svg [landingIcon]="link.icon" />
                </div>
                <div t0ItemContent>
                  <div t0ItemTitle>{{ link.title }}</div>
                  <p t0ItemDescription>{{ link.description }}</p>
                </div>
                <svg landingIcon="arrow-right-01" class="size-4 shrink-0 text-muted-foreground" />
              </a>
            </div>
          }
        </div>
      </div>
    </div>
  `,
})
export class LandingPayments {
  protected readonly links = LINKS;
}

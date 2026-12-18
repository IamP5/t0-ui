import { Component } from '@angular/core';
import { LucideArchive, LucideEllipsis, LucideLink, LucidePencil, LucidePlus } from '@lucide/angular';
import { Badge } from '@/components/ui/badge/badge';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb/breadcrumb';
import { Button } from '@/components/ui/button/button';
import {
  Menu,
  MenuContent,
  MenuHighlight,
  MenuItem,
  MenuSeparator,
  MenuTrigger,
} from '@/components/ui/dropdown-menu/dropdown-menu';
import { PopupLazy } from '@/lib/popup';

@Component({
  selector: 't0-page-header',
  imports: [
    Badge,
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
    Button,
    LucideArchive,
    LucideEllipsis,
    LucideLink,
    LucidePencil,
    LucidePlus,
    Menu,
    MenuContent,
    MenuHighlight,
    MenuItem,
    MenuSeparator,
    MenuTrigger,
    PopupLazy,
  ],
  host: { class: 'flex flex-col gap-4' },
  template: `
    <nav t0Breadcrumb>
      <ol t0BreadcrumbList>
        <li t0BreadcrumbItem><a t0BreadcrumbLink href="#">Acme</a></li>
        <li t0BreadcrumbSeparator></li>
        <li t0BreadcrumbItem><a t0BreadcrumbLink href="#">Projects</a></li>
        <li t0BreadcrumbSeparator></li>
        <li t0BreadcrumbItem><span t0BreadcrumbPage>Checkout redesign</span></li>
      </ol>
    </nav>
    <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
      <div class="flex min-w-0 flex-col gap-1">
        <div class="flex flex-wrap items-center gap-x-3 gap-y-1">
          <h1 class="text-2xl font-semibold tracking-tight text-balance">Checkout redesign</h1>
          <span t0Badge variant="secondary">On track</span>
        </div>
        <p class="text-sm text-pretty text-muted-foreground">One review step, saved cards and a rollout that starts on October 14.</p>
      </div>
      <div class="flex shrink-0 items-center gap-2">
        <button t0Button><svg lucidePlus data-icon="inline-start" /> New issue</button>
        <button t0Button variant="outline">Share</button>
        <ng-container t0Menu presentation="auto">
          <button t0MenuTrigger variant="outline" size="icon" aria-label="More actions"><svg lucideEllipsis /></button>
          <div t0MenuContent align="end" class="w-44">
            <ng-container *t0PopupLazy>
              <span t0MenuHighlight></span>
              <div t0MenuItem value="copy"><svg lucideLink /> Copy link</div>
              <div t0MenuItem value="edit"><svg lucidePencil /> Edit details</div>
              <div t0MenuSeparator></div>
              <div t0MenuItem value="archive"><svg lucideArchive /> Archive</div>
            </ng-container>
          </div>
        </ng-container>
      </div>
    </div>
  `,
})
export class PageHeader {}

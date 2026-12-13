import { Component } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import { Separator } from '@/components/ui/separator/separator';
import { SidebarTrigger } from '@/components/ui/sidebar/sidebar';

@Component({
  selector: 't0-site-header',
  imports: [Button, Separator, SidebarTrigger],
  host: { class: 'contents' },
  template: `
    <header
      class="flex h-(--header-height) shrink-0 items-center gap-2 border-b transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-(--header-height)"
    >
      <div class="flex w-full items-center gap-1 px-4 lg:gap-2 lg:px-6">
        <button t0SidebarTrigger class="-ml-1"></button>
        <div t0Separator orientation="vertical" class="mx-2 data-[orientation=vertical]:h-4"></div>
        <h1 class="text-base font-medium">Documents</h1>
        <div class="ml-auto flex items-center gap-2">
          <a
            t0Button
            variant="ghost"
            size="sm"
            href="https://github.com/shadcn-ui/ui/tree/main/apps/v4/app/(examples)/dashboard"
            rel="noopener noreferrer"
            target="_blank"
            class="hidden sm:flex dark:text-foreground"
          >
            GitHub
          </a>
        </div>
      </div>
    </header>
  `,
})
export class SiteHeader {}

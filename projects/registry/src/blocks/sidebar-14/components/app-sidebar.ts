import { Component, input } from '@angular/core';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarGroupLabel,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarRail,
  type SidebarSide,
} from '@/components/ui/sidebar/sidebar';

// This is sample data.
const data = {
  navMain: [
    {
      title: 'Getting Started',
      url: '#',
      items: [
        { title: 'Installation', url: '#' },
        { title: 'Project Structure', url: '#' },
      ],
    },
    {
      title: 'Build Your Application',
      url: '#',
      items: [
        { title: 'Routing', url: '#' },
        { title: 'Data Fetching', url: '#', isActive: true },
        { title: 'Rendering', url: '#' },
        { title: 'Caching', url: '#' },
        { title: 'Styling', url: '#' },
        { title: 'Optimizing', url: '#' },
        { title: 'Configuring', url: '#' },
        { title: 'Testing', url: '#' },
        { title: 'Authentication', url: '#' },
        { title: 'Deploying', url: '#' },
        { title: 'Upgrading', url: '#' },
        { title: 'Examples', url: '#' },
      ],
    },
    {
      title: 'API Reference',
      url: '#',
      items: [
        { title: 'Components', url: '#' },
        { title: 'File Conventions', url: '#' },
        { title: 'Functions', url: '#' },
        { title: 'next.config.js Options', url: '#' },
        { title: 'CLI', url: '#' },
        { title: 'Edge Runtime', url: '#' },
      ],
    },
    {
      title: 'Architecture',
      url: '#',
      items: [
        { title: 'Accessibility', url: '#' },
        { title: 'Fast Refresh', url: '#' },
        { title: 'Next.js Compiler', url: '#' },
        { title: 'Supported Browsers', url: '#' },
        { title: 'Turbopack', url: '#' },
      ],
    },
    {
      title: 'Community',
      url: '#',
      items: [{ title: 'Contribution Guide', url: '#' }],
    },
  ] as { title: string; url: string; items: { title: string; url: string; isActive?: boolean }[] }[],
};

// The host draws no box, so the sidebar inside it lays out as a child of the provider.
@Component({
  selector: 't0-app-sidebar',
  imports: [
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarGroupContent,
    SidebarGroupLabel,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
    SidebarRail,
  ],
  host: { class: 'contents' },
  template: `
    <aside t0Sidebar [side]="side()" aria-label="Table of Contents">
      <div t0SidebarContent>
        <div t0SidebarGroup>
          <div t0SidebarGroupLabel>Table of Contents</div>
          <div t0SidebarGroupContent>
            <ul t0SidebarMenu>
              @for (item of data.navMain; track item.title) {
                <li t0SidebarMenuItem>
                  <a t0SidebarMenuButton [href]="item.url" class="font-medium">{{ item.title }}</a>
                  @if (item.items.length) {
                    <ul t0SidebarMenuSub>
                      @for (sub of item.items; track sub.title) {
                        <li t0SidebarMenuSubItem>
                          <a t0SidebarMenuSubButton [href]="sub.url" [isActive]="sub.isActive ?? false">{{ sub.title }}</a>
                        </li>
                      }
                    </ul>
                  }
                </li>
              }
            </ul>
          </div>
        </div>
      </div>
      <button t0SidebarRail></button>
    </aside>
  `,
})
export class AppSidebar {
  readonly side = input<SidebarSide>('left');
  protected readonly data = data;
}

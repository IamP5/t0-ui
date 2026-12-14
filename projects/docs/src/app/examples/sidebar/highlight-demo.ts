import { Component, signal } from '@angular/core';
import {
  LucideArchive,
  LucideChevronRight,
  LucideDynamicIcon,
  LucideFile,
  LucideFolder,
  LucideFrame,
  LucideInbox,
  LucideMap,
  LucideSend,
  LucideTrash,
} from '@lucide/angular';
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@/components/ui/collapsible/collapsible';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupLabel,
  SidebarInset,
  SidebarMenu,
  SidebarMenuBadge,
  SidebarMenuButton,
  SidebarMenuHighlight,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  sidebarMenuButtonVariants,
} from '@/components/ui/sidebar/sidebar';

@Component({
  selector: 'docs-sidebar-highlight-demo',
  imports: [
    Collapsible,
    CollapsiblePanel,
    CollapsibleTrigger,
    LucideChevronRight,
    LucideDynamicIcon,
    LucideFolder,
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarGroupLabel,
    SidebarInset,
    SidebarMenu,
    SidebarMenuBadge,
    SidebarMenuButton,
    SidebarMenuHighlight,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
    SidebarProvider,
  ],
  template: `
    <div class="h-[34rem] w-full overflow-hidden rounded-lg border">
      <div t0SidebarProvider class="h-full min-h-0">
        <aside t0Sidebar collapsible="none" aria-label="Mail" class="border-e">
          <div t0SidebarContent>
            <div t0SidebarGroup>
              <div t0SidebarGroupLabel>Mailboxes</div>
              <ul t0SidebarMenu>
                <li t0SidebarMenuHighlight></li>
                @for (box of mailboxes; track box.name) {
                  <li t0SidebarMenuItem>
                    <button t0SidebarMenuButton [isActive]="open() === box.name" (click)="open.set(box.name)">
                      <svg [lucideIcon]="box.icon" />
                      <span>{{ box.name }}</span>
                    </button>
                    @if (box.unread) {
                      <div t0SidebarMenuBadge>{{ box.unread }}</div>
                    }
                  </li>
                }
                <li t0SidebarMenuItem>
                  <div t0Collapsible defaultOpen class="group/collapsible">
                    <button t0CollapsibleTrigger data-sidebar="menu-button" data-size="default" [class]="menuButton()">
                      <svg lucideFolder />
                      <span>Folders</span>
                      <svg
                        lucideChevronRight
                        class="ms-auto transition-transform duration-motion-collapse ease-motion-collapse group-data-open/collapsible:rotate-90"
                      />
                    </button>
                    <div t0CollapsiblePanel class="motion-collapse">
                      <ul t0SidebarMenuSub>
                        <li t0SidebarMenuHighlight></li>
                        @for (folder of folders; track folder) {
                          <li t0SidebarMenuSubItem>
                            <button t0SidebarMenuSubButton class="w-full" [isActive]="open() === folder" (click)="open.set(folder)">
                              <span>{{ folder }}</span>
                            </button>
                          </li>
                        }
                      </ul>
                    </div>
                  </div>
                </li>
              </ul>
            </div>
            <div t0SidebarGroup>
              <div t0SidebarGroupLabel>Projects</div>
              <ul t0SidebarMenu highlight="hover">
                <li t0SidebarMenuHighlight></li>
                @for (project of projects; track project.name) {
                  <li t0SidebarMenuItem>
                    <a t0SidebarMenuButton href="#">
                      <svg [lucideIcon]="project.icon" />
                      <span>{{ project.name }}</span>
                    </a>
                  </li>
                }
              </ul>
            </div>
          </div>
        </aside>
        <main t0SidebarInset>
          <p class="p-4 text-sm font-medium">{{ open() }}</p>
        </main>
      </div>
    </div>
  `,
})
export class SidebarHighlightDemo {
  protected readonly mailboxes = [
    { name: 'Inbox', icon: LucideInbox, unread: 24 },
    { name: 'Drafts', icon: LucideFile, unread: 0 },
    { name: 'Sent', icon: LucideSend, unread: 0 },
    { name: 'Archive', icon: LucideArchive, unread: 0 },
    { name: 'Trash', icon: LucideTrash, unread: 0 },
  ];
  protected readonly folders = ['Invoices', 'Receipts', 'Travel'];
  protected readonly projects = [
    { name: 'Design Engineering', icon: LucideFrame },
    { name: 'Roadmap', icon: LucideMap },
  ];
  protected readonly menuButton = sidebarMenuButtonVariants;
  protected readonly open = signal('Inbox');
}

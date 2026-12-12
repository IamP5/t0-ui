import { Component } from '@angular/core';
import {
  LucideBell,
  LucideCheck,
  LucideDynamicIcon,
  LucideGlobe,
  LucideHouse,
  LucideKeyboard,
  LucideLink,
  LucideLock,
  LucideMenu,
  LucideMessageCircle,
  LucidePaintbrush,
  LucideSettings,
  LucideVideo,
} from '@lucide/angular';
import {
  Breadcrumb,
  BreadcrumbItem,
  BreadcrumbLink,
  BreadcrumbList,
  BreadcrumbPage,
  BreadcrumbSeparator,
} from '@/components/ui/breadcrumb/breadcrumb';
import {
  Dialog,
  DialogBackdrop,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from '@/components/ui/dialog/dialog';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarGroupContent,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuItem,
  SidebarProvider,
} from '@/components/ui/sidebar/sidebar';
import { PopupLazy } from '@/lib/popup';

const data = {
  nav: [
    { name: 'Notifications', icon: LucideBell },
    { name: 'Navigation', icon: LucideMenu },
    { name: 'Home', icon: LucideHouse },
    { name: 'Appearance', icon: LucidePaintbrush },
    { name: 'Messages & media', icon: LucideMessageCircle },
    { name: 'Language & region', icon: LucideGlobe },
    { name: 'Accessibility', icon: LucideKeyboard },
    { name: 'Mark as read', icon: LucideCheck },
    { name: 'Audio & video', icon: LucideVideo },
    { name: 'Connected accounts', icon: LucideLink },
    { name: 'Privacy & visibility', icon: LucideLock },
    { name: 'Advanced', icon: LucideSettings },
  ],
};

// The dialog is open when the page is drawn, as shadcn's starts with `open` set. Focus goes to the
// close button, the last child of the content, as it does in shadcn's.
@Component({
  selector: 't0-settings-dialog',
  imports: [
    Breadcrumb,
    BreadcrumbItem,
    BreadcrumbLink,
    BreadcrumbList,
    BreadcrumbPage,
    BreadcrumbSeparator,
    Dialog,
    DialogBackdrop,
    DialogContent,
    DialogDescription,
    DialogTitle,
    DialogTrigger,
    LucideDynamicIcon,
    PopupLazy,
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarGroupContent,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuItem,
    SidebarProvider,
  ],
  host: { class: 'contents' },
  template: `
    <ng-container t0Dialog [defaultOpen]="true">
      <button t0DialogTrigger variant="default" size="sm">Open Dialog</button>
      <div t0DialogBackdrop></div>
      <div
        t0DialogContent
        initialFocus="button:last-child"
        class="overflow-hidden p-0 md:max-h-[500px] md:max-w-[700px] lg:max-w-[800px]"
      >
        <ng-container *t0PopupLazy>
          <h2 t0DialogTitle class="sr-only">Settings</h2>
          <p t0DialogDescription class="sr-only">Customize your settings here.</p>
          <div t0SidebarProvider class="items-start">
            <nav t0Sidebar collapsible="none" class="hidden md:flex" aria-label="Settings">
              <div t0SidebarContent>
                <div t0SidebarGroup>
                  <div t0SidebarGroupContent>
                    <ul t0SidebarMenu>
                      @for (item of data.nav; track item.name) {
                        <li t0SidebarMenuItem>
                          <a t0SidebarMenuButton href="#" [isActive]="item.name === 'Messages & media'">
                            <svg [lucideIcon]="item.icon" />
                            <span>{{ item.name }}</span>
                          </a>
                        </li>
                      }
                    </ul>
                  </div>
                </div>
              </div>
            </nav>
            <main class="flex h-[480px] flex-1 flex-col overflow-hidden">
              <header
                class="flex h-16 shrink-0 items-center gap-2 transition-[width,height] ease-linear group-has-data-[collapsible=icon]/sidebar-wrapper:h-12"
              >
                <div class="flex items-center gap-2 px-4">
                  <nav t0Breadcrumb>
                    <ol t0BreadcrumbList>
                      <li t0BreadcrumbItem class="hidden md:block">
                        <a t0BreadcrumbLink href="#">Settings</a>
                      </li>
                      <li t0BreadcrumbSeparator class="hidden md:block"></li>
                      <li t0BreadcrumbItem>
                        <span t0BreadcrumbPage>Messages & media</span>
                      </li>
                    </ol>
                  </nav>
                </div>
              </header>
              <div class="flex flex-1 flex-col gap-4 overflow-y-auto p-4 pt-0">
                @for (index of tiles; track index) {
                  <div class="aspect-video max-w-3xl rounded-xl bg-muted/50"></div>
                }
              </div>
            </main>
          </div>
        </ng-container>
      </div>
    </ng-container>
  `,
})
export class SettingsDialog {
  protected readonly data = data;
  protected readonly tiles = Array.from({ length: 10 }, (_, index) => index);
}

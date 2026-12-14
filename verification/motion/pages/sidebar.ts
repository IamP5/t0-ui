import { Component, provideZonelessChangeDetection, signal, viewChild } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import { Collapsible, CollapsiblePanel, CollapsibleTrigger } from '@/components/ui/collapsible/collapsible';
import {
  Sidebar,
  SidebarContent,
  SidebarGroup,
  SidebarInset,
  SidebarMenu,
  SidebarMenuButton,
  SidebarMenuHighlight,
  SidebarMenuItem,
  SidebarMenuSub,
  SidebarMenuSubButton,
  SidebarMenuSubItem,
  SidebarProvider,
  sidebarMenuButtonVariants,
} from '@/components/ui/sidebar/sidebar';

// The first menu follows the active button, the second the mouse and the focus. The last has no
// highlight, so its buttons are what the others have to look like.
@Component({
  selector: 'app-root',
  imports: [
    Collapsible,
    CollapsiblePanel,
    CollapsibleTrigger,
    Sidebar,
    SidebarContent,
    SidebarGroup,
    SidebarInset,
    SidebarMenu,
    SidebarMenuButton,
    SidebarMenuHighlight,
    SidebarMenuItem,
    SidebarMenuSub,
    SidebarMenuSubButton,
    SidebarMenuSubItem,
    SidebarProvider,
  ],
  template: `
    <button id="before">Before</button>
    <div t0SidebarProvider [(open)]="expanded">
      <aside t0Sidebar collapsible="icon" aria-label="Main">
        <div t0SidebarContent>
          <div t0SidebarGroup>
            <ul t0SidebarMenu id="menu">
              <li id="fill" t0SidebarMenuHighlight></li>
              @for (name of pages; track name) {
                <li t0SidebarMenuItem>
                  <button t0SidebarMenuButton [id]="name" [size]="name === 'trash' ? 'lg' : 'default'" [isActive]="active() === name" (click)="active.set(name)">
                    <span>{{ name }}</span>
                  </button>
                </li>
              }
              <li t0SidebarMenuItem>
                <div t0Collapsible [(open)]="folders">
                  <button t0CollapsibleTrigger id="folders" data-sidebar="menu-button" [class]="look"><span>folders</span></button>
                  <div t0CollapsiblePanel id="panel" [class]="moves() ? 'motion-collapse' : ''">
                    <ul t0SidebarMenuSub id="sub">
                      <li id="sub-fill" t0SidebarMenuHighlight></li>
                      @for (name of ['bills', 'travel']; track name) {
                        <li t0SidebarMenuSubItem>
                          <button t0SidebarMenuSubButton class="w-full" [id]="name" [isActive]="active() === name" (click)="active.set(name)"><span>{{ name }}</span></button>
                        </li>
                      }
                    </ul>
                  </div>
                </div>
              </li>
            </ul>
          </div>
          <div t0SidebarGroup>
            <ul t0SidebarMenu highlight="hover">
              <li id="glow" t0SidebarMenuHighlight></li>
              <li t0SidebarMenuItem>
                <button t0SidebarMenuButton id="guides"><span>guides</span></button>
                <ul t0SidebarMenuSub highlight="hover">
                  <li id="sub-glow" t0SidebarMenuHighlight></li>
                  <li t0SidebarMenuSubItem><button t0SidebarMenuSubButton class="w-full" id="install"><span>install</span></button></li>
                  <li t0SidebarMenuSubItem><button t0SidebarMenuSubButton class="w-full" id="deploy"><span>deploy</span></button></li>
                </ul>
              </li>
              <li t0SidebarMenuItem><button t0SidebarMenuButton id="current" isActive><span>current</span></button></li>
              <li t0SidebarMenuItem><button t0SidebarMenuButton id="news"><span>news</span></button></li>
              <li t0SidebarMenuItem><button t0SidebarMenuButton id="jobs"><span>jobs</span></button></li>
            </ul>
          </div>
          <div t0SidebarGroup>
            <ul t0SidebarMenu>
              <li id="faint" t0SidebarMenuHighlight></li>
              <li t0SidebarMenuItem><button t0SidebarMenuButton id="locked" isActive disabled><span>locked</span></button></li>
            </ul>
          </div>
          <div t0SidebarGroup>
            <ul t0SidebarMenu>
              <li id="ink" t0SidebarMenuHighlight class="bg-sidebar-primary"></li>
              @for (name of ['home', 'away']; track name) {
                <li t0SidebarMenuItem>
                  <button
                    t0SidebarMenuButton
                    [id]="name"
                    [isActive]="place() === name"
                    (click)="place.set(name)"
                    class="data-active:text-sidebar-primary-foreground data-active:hover:bg-sidebar-primary data-active:hover:text-sidebar-primary-foreground not-hover:transition-[width,height,padding,color] duration-motion-moderate ease-motion-in-out"
                  ><span>{{ name }}</span></button>
                </li>
              }
            </ul>
            <span id="primary" class="bg-sidebar-primary text-sidebar-primary-foreground">Primary</span>
          </div>
          <div t0SidebarGroup>
            <ul t0SidebarMenu>
              <li t0SidebarMenuItem><button t0SidebarMenuButton id="plain" isActive><span>plain</span></button></li>
              <li t0SidebarMenuItem><button t0SidebarMenuButton id="plain-lg" size="lg"><span>plain</span></button></li>
            </ul>
          </div>
        </div>
      </aside>
      <main t0SidebarInset id="inset">Inset</main>
    </div>
  `,
})
export class App {
  readonly pages = ['inbox', 'drafts', 'sent', 'trash'];
  readonly look = sidebarMenuButtonVariants();
  readonly active = signal('inbox');
  readonly place = signal('home');
  readonly expanded = signal(true);
  readonly folders = signal(true);
  readonly moves = signal(true);
  readonly provider = viewChild.required(SidebarProvider);

  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });

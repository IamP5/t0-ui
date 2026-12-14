import { Component, provideZonelessChangeDetection } from '@angular/core';
import { bootstrapApplication } from '@angular/platform-browser';
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
} from '@/components/ui/navigation-menu/navigation-menu';

@Component({
  selector: 'app-root',
  imports: [NavigationMenu, NavigationMenuContent, NavigationMenuItem, NavigationMenuLink, NavigationMenuList, NavigationMenuTrigger],
  template: `
    <nav t0NavigationMenu aria-label="Main">
      <ul t0NavigationMenuList>
        <li t0NavigationMenuItem>
          <button id="open-first" t0NavigationMenuTrigger>First</button>
          <div id="first" t0NavigationMenuContent>
            <ul class="w-56">
              <li><a t0NavigationMenuLink href="#a">Introduction</a></li>
            </ul>
          </div>
        </li>
        <li t0NavigationMenuItem>
          <button id="open-second" t0NavigationMenuTrigger>Second</button>
          <div id="second" t0NavigationMenuContent>
            <ul class="h-40 w-96">
              <li><a t0NavigationMenuLink href="#b">Components</a></li>
            </ul>
          </div>
        </li>
      </ul>
    </nav>
  `,
})
export class App {
  constructor() {
    Object.assign(globalThis, { app: this });
  }
}

void bootstrapApplication(App, { providers: [provideZonelessChangeDetection()] });

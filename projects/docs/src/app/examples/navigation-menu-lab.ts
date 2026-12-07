import { Component, signal } from '@angular/core';
import { Button } from '@/components/ui/button/button';
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuIndicator,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from '@/components/ui/navigation-menu/navigation-menu';

@Component({
  selector: 'docs-navigation-menu-lab',
  imports: [
    Button,
    NavigationMenu,
    NavigationMenuContent,
    NavigationMenuIndicator,
    NavigationMenuItem,
    NavigationMenuLink,
    NavigationMenuList,
    NavigationMenuTrigger,
  ],
  template: `
    <div class="flex flex-col items-start gap-8">
      @for (align of aligns; track align) {
        <nav t0NavigationMenu [align]="align" [attr.aria-label]="'Viewport at the ' + align">
          <ul t0NavigationMenuList>
            <li t0NavigationMenuItem>
              <button t0NavigationMenuTrigger class="capitalize">{{ align }}</button>
              <div t0NavigationMenuContent>
                <ul class="w-72">
                  <li><a t0NavigationMenuLink href="#">The panel lines up with the {{ align }} of its trigger.</a></li>
                </ul>
              </div>
            </li>
            <li t0NavigationMenuItem>
              <button t0NavigationMenuTrigger>Wider</button>
              <div t0NavigationMenuContent>
                <ul class="grid w-96 grid-cols-2">
                  <li><a t0NavigationMenuLink href="#">The viewport resizes</a></li>
                  <li><a t0NavigationMenuLink href="#">and moves to this trigger.</a></li>
                </ul>
              </div>
            </li>
          </ul>
        </nav>
      }

      <nav t0NavigationMenu aria-label="Current page">
        <ul t0NavigationMenuList>
          <li t0NavigationMenuItem>
            <a t0NavigationMenuLink href="#" current [class]="triggerStyle">Home</a>
          </li>
          <li t0NavigationMenuItem>
            <button t0NavigationMenuTrigger>Products</button>
            <div t0NavigationMenuContent>
              <ul class="w-56">
                <li><a t0NavigationMenuLink href="#">Analytics</a></li>
                <li><a t0NavigationMenuLink href="#" [closeOnSelect]="false">Stays open when pressed</a></li>
              </ul>
            </div>
          </li>
          <li t0NavigationMenuItem>
            <button t0NavigationMenuTrigger disabled>Disabled</button>
            <div t0NavigationMenuContent>
              <ul class="w-56">
                <li><a t0NavigationMenuLink href="#">Never shown</a></li>
              </ul>
            </div>
          </li>
        </ul>
        <div t0NavigationMenuIndicator followHover></div>
      </nav>

      <nav t0NavigationMenu orientation="vertical" aria-label="Vertical">
        <ul t0NavigationMenuList class="flex-col items-start">
          <li t0NavigationMenuItem>
            <button t0NavigationMenuTrigger>Guides</button>
            <div t0NavigationMenuContent>
              <ul class="w-56">
                <li><a t0NavigationMenuLink href="#">Opens beside its trigger</a></li>
              </ul>
            </div>
          </li>
          <li t0NavigationMenuItem>
            <a t0NavigationMenuLink href="#" [class]="triggerStyle">Changelog</a>
          </li>
        </ul>
      </nav>

      <nav t0NavigationMenu [openOnHover]="false" aria-label="Click only">
        <ul t0NavigationMenuList>
          <li t0NavigationMenuItem>
            <button t0NavigationMenuTrigger>Press me</button>
            <div t0NavigationMenuContent>
              <ul class="w-56">
                <li><a t0NavigationMenuLink href="#">Resting the pointer opens nothing here</a></li>
              </ul>
            </div>
          </li>
        </ul>
      </nav>

      <div class="flex flex-wrap items-center gap-4">
        <nav t0NavigationMenu [(value)]="open" [delay]="400" [closeDelay]="600" aria-label="Controlled">
          <ul t0NavigationMenuList>
            <li t0NavigationMenuItem value="pricing">
              <button t0NavigationMenuTrigger>Pricing</button>
              <div t0NavigationMenuContent>
                <ul class="w-56">
                  <li><a t0NavigationMenuLink href="#">Plans</a></li>
                </ul>
              </div>
            </li>
            <li t0NavigationMenuItem value="company">
              <button t0NavigationMenuTrigger>Company</button>
              <div t0NavigationMenuContent>
                <ul class="w-56">
                  <li><a t0NavigationMenuLink href="#">About</a></li>
                </ul>
              </div>
            </li>
          </ul>
        </nav>
        <button t0Button variant="outline" size="sm" (click)="open.set('company')">Show the second panel</button>
        <span class="text-sm text-muted-foreground">Open: {{ open() ?? 'none' }}</span>
      </div>
    </div>
  `,
})
export class NavigationMenuLab {
  protected readonly aligns = ['start', 'center', 'end'] as const;
  protected readonly triggerStyle = navigationMenuTriggerStyle();
  protected readonly open = signal<string | null>(null);
}

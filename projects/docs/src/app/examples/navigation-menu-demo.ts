import { Component } from '@angular/core';
import { LucideCircleCheck, LucideCircleDashed, LucideCircleExclamationPoint } from '@lucide/angular';
import {
  NavigationMenu,
  NavigationMenuContent,
  NavigationMenuItem,
  NavigationMenuLink,
  NavigationMenuList,
  NavigationMenuTrigger,
  navigationMenuTriggerStyle,
} from '@/components/ui/navigation-menu/navigation-menu';

@Component({
  selector: 'docs-navigation-menu-demo',
  imports: [
    LucideCircleCheck,
    LucideCircleDashed,
    LucideCircleExclamationPoint,
    NavigationMenu,
    NavigationMenuContent,
    NavigationMenuItem,
    NavigationMenuLink,
    NavigationMenuList,
    NavigationMenuTrigger,
  ],
  template: `
    <nav t0NavigationMenu aria-label="Main">
      <ul t0NavigationMenuList>
        <li t0NavigationMenuItem>
          <button t0NavigationMenuTrigger>Getting started</button>
          <div t0NavigationMenuContent>
            <ul class="w-96">
              @for (link of gettingStarted; track link.title) {
                <li>
                  <a t0NavigationMenuLink [href]="link.href">
                    <div class="flex flex-col gap-1 text-sm">
                      <div class="leading-none font-medium">{{ link.title }}</div>
                      <div class="line-clamp-2 text-muted-foreground">{{ link.description }}</div>
                    </div>
                  </a>
                </li>
              }
            </ul>
          </div>
        </li>
        <li t0NavigationMenuItem class="hidden md:flex">
          <button t0NavigationMenuTrigger>Components</button>
          <div t0NavigationMenuContent>
            <ul class="grid w-[400px] gap-2 md:w-[500px] md:grid-cols-2 lg:w-[600px]">
              @for (link of components; track link.title) {
                <li>
                  <a t0NavigationMenuLink [href]="link.href">
                    <div class="flex flex-col gap-1 text-sm">
                      <div class="leading-none font-medium">{{ link.title }}</div>
                      <div class="line-clamp-2 text-muted-foreground">{{ link.description }}</div>
                    </div>
                  </a>
                </li>
              }
            </ul>
          </div>
        </li>
        <li t0NavigationMenuItem>
          <button t0NavigationMenuTrigger>With Icon</button>
          <div t0NavigationMenuContent>
            <ul class="grid w-[200px]">
              <li>
                <a t0NavigationMenuLink href="#" class="flex-row items-center gap-2">
                  <svg lucideCircleExclamationPoint />
                  Backlog
                </a>
                <a t0NavigationMenuLink href="#" class="flex-row items-center gap-2">
                  <svg lucideCircleDashed />
                  To Do
                </a>
                <a t0NavigationMenuLink href="#" class="flex-row items-center gap-2">
                  <svg lucideCircleCheck />
                  Done
                </a>
              </li>
            </ul>
          </div>
        </li>
        <li t0NavigationMenuItem>
          <a t0NavigationMenuLink href="#" [class]="triggerStyle">Docs</a>
        </li>
      </ul>
    </nav>
  `,
})
export class NavigationMenuDemo {
  protected readonly triggerStyle = navigationMenuTriggerStyle();

  protected readonly gettingStarted = [
    { title: 'Introduction', href: '#', description: 'Re-usable components built with Tailwind CSS.' },
    { title: 'Installation', href: '#', description: 'How to install dependencies and structure your app.' },
    { title: 'Typography', href: '#', description: 'Styles for headings, paragraphs, lists...etc' },
  ];

  protected readonly components = [
    {
      title: 'Alert Dialog',
      href: '#',
      description: 'A modal dialog that interrupts the user with important content and expects a response.',
    },
    {
      title: 'Hover Card',
      href: '#',
      description: 'For sighted users to preview content available behind a link.',
    },
    {
      title: 'Progress',
      href: '#',
      description:
        'Displays an indicator showing the completion progress of a task, typically displayed as a progress bar.',
    },
    {
      title: 'Scroll-area',
      href: '#',
      description: 'Visually or semantically separates content.',
    },
    {
      title: 'Tabs',
      href: '#',
      description: 'A set of layered sections of content—known as tab panels—that are displayed one at a time.',
    },
    {
      title: 'Tooltip',
      href: '#',
      description:
        'A popup that displays information related to an element when the element receives keyboard focus or the mouse hovers over it.',
    },
  ];
}

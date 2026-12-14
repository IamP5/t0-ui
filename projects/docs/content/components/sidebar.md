---
title: Sidebar
description: A composable, themeable and customizable sidebar component.
---

::preview name="sidebar" type="block" picture="sidebar-demo" previewClass="h-auto p-0 *:*:aspect-[4/2.5] *:*:h-auto *:*:rounded-none *:*:border-0" caption="A sidebar that collapses to icons."

Sidebars are one of the most complex components to build. They are central to any application and often contain a lot of moving parts.

We now have a solid foundation to build on top of. Composable. Themeable. Customizable.

[Browse the Blocks Library](/blocks).

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/sidebar
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 @lucide/angular class-variance-authority clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/button @t0/input @t0/sheet @t0/skeleton @t0/form-touch @t0/highlight @t0/use-mobile
```

::step Copy and paste the following code into your project.

::source name="sidebar" title="components/ui/sidebar/sidebar.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts showLineNumbers title="app.ts"
import { Component } from '@angular/core';
import { RouterOutlet } from '@angular/router';
import { SidebarProvider, SidebarTrigger } from '@/components/ui/sidebar/sidebar';
import { AppSidebar } from './app-sidebar';

@Component({
  selector: 'app-root',
  imports: [AppSidebar, RouterOutlet, SidebarProvider, SidebarTrigger],
  template: `
    <div t0SidebarProvider>
      <app-sidebar />
      <main>
        <button t0SidebarTrigger></button>
        <router-outlet />
      </main>
    </div>
  `,
})
export class App {}
```

```ts showLineNumbers title="app-sidebar.ts"
import { Component } from '@angular/core';
import {
  Sidebar,
  SidebarContent,
  SidebarFooter,
  SidebarGroup,
  SidebarHeader,
} from '@/components/ui/sidebar/sidebar';

@Component({
  selector: 'app-sidebar',
  imports: [Sidebar, SidebarContent, SidebarFooter, SidebarGroup, SidebarHeader],
  host: { class: 'contents' },
  template: `
    <aside t0Sidebar aria-label="Main navigation">
      <div t0SidebarHeader></div>
      <div t0SidebarContent>
        <div t0SidebarGroup></div>
        <div t0SidebarGroup></div>
      </div>
      <div t0SidebarFooter></div>
    </aside>
  `,
})
export class AppSidebar {}
```

`contents` keeps the host element of `app-sidebar` out of the layout. With the `inset` variant, write the `t0Sidebar` element straight in the provider instead, since `t0SidebarInset` finds it as its sibling.

## Composition

Use the following composition to build a `Sidebar` layout. Each name is the class you import, and its selector is the name with a `t0` in front, such as `t0SidebarMenuButton`.

```text
SidebarProvider
├── Sidebar
│   ├── SidebarHeader
│   ├── SidebarContent
│   │   ├── SidebarGroup
│   │   │   ├── SidebarGroupLabel
│   │   │   ├── SidebarGroupAction
│   │   │   ├── SidebarGroupContent
│   │   │   └── SidebarMenu
│   │   │       ├── SidebarMenuItem
│   │   │       │   ├── SidebarMenuButton
│   │   │       │   ├── SidebarMenuAction
│   │   │       │   └── SidebarMenuBadge
│   │   │       └── SidebarMenuItem
│   │   │           ├── SidebarMenuButton
│   │   │           └── SidebarMenuSub
│   │   │               ├── SidebarMenuSubItem
│   │   │               └── SidebarMenuSubItem
│   │   └── SidebarGroup
│   │       └── SidebarMenu
│   │           ├── SidebarMenuItem
│   │           └── SidebarMenuItem
│   ├── SidebarFooter
│   └── SidebarRail
├── SidebarInset
└── SidebarTrigger
```

## Structure

- **SidebarProvider** — Handles collapsible state and provides sidebar context to child components.
- **Sidebar** — The main collapsible sidebar panel.
- **SidebarHeader** — Sticky at the top; use for branding, titles, or workspace switchers.
- **SidebarFooter** — Sticky at the bottom; use for user menus, settings, or actions.
- **SidebarContent** — Scrollable region between the header and footer.
- **SidebarGroup** — Groups related navigation with optional label, action, and content areas.
- **SidebarMenu** / **SidebarMenuItem** — Menu structure for links, badges, actions, and nested submenus.
- **SidebarRail** — A strip along the edge of the sidebar that toggles it when clicked.
- **SidebarInset** — Wraps main content when using the `inset` variant.
- **SidebarTrigger** — Control that toggles the sidebar open or collapsed.

## SidebarProvider

The `t0SidebarProvider` directive holds the state of the sidebar, and every part inside it reads that state. You should always wrap your application in an element with `t0SidebarProvider`.

### Props

| Name                 | Type                | Description                                                                                         |
| -------------------- | ------------------- | --------------------------------------------------------------------------------------------------- |
| `defaultOpen`        | `boolean`           | Default open state of the sidebar.                                                                  |
| `open`               | `boolean`           | Open state of the sidebar (controlled).                                                             |
| `(openChange)`       | `boolean`           | Emits the new open state of the sidebar (controlled).                                               |
| `(beforeOpenChange)` | `SidebarOpenChange` | Emits before the open state changes, with the reason and the event. Call `cancel()` to keep it as it is. |
| `(openMobileChange)` | `boolean`           | Emits the new open state of the mobile sheet.                                                       |
| `class`              | `ClassValue`        | Classes for the wrapper.                                                                            |

Each change of the open state writes the cookie `sidebar_state`, which lasts a week. To keep the state across visits, read the cookie when the app starts, or on the server, and pass it as `[defaultOpen]`. The mobile sheet leaves the cookie alone.

### Width

The provider sets the width of the sidebar as the `--sidebar-width` and `--sidebar-width-icon` CSS variables on its own element, and the mobile sheet sets `--sidebar-width` on itself. If you have a single sidebar in your application, change the values in `sidebar.ts`.

```ts showLineNumbers title="components/ui/sidebar/sidebar.ts"
host: {
  '[style.--sidebar-width]': '"16rem"',
  '[style.--sidebar-width-icon]': '"3rem"',
},
```

For multiple sidebars in your application, bind the `--sidebar-width` CSS variable on each provider. A binding in your template wins over the provider's own.

```angular-html showLineNumbers
<div t0SidebarProvider [style.--sidebar-width]="'20rem'">
  <aside t0Sidebar aria-label="Main navigation"></aside>
</div>
```

The mobile sheet is `18rem` wide. It sets the variable on itself, so change `'18rem'` in `sidebar.ts` to change it.

### Keyboard Shortcut

To trigger the sidebar, press `b` with <kbd>Ctrl</kbd> or <kbd>⌘</kbd>, on every platform. One press toggles every sidebar on the page, and the shortcut pauses while a modal dialog is open, the mobile sheet included.

```ts showLineNumbers title="components/ui/sidebar/sidebar.ts"
export const SIDEBAR_KEYBOARD_SHORTCUT = 'mod+b';
const SHORTCUT_KEYS = `${SIDEBAR_KEYBOARD_SHORTCUT} meta+b ctrl+b`;
```

## Sidebar

The main `t0Sidebar` component used to render a collapsible sidebar. Give it an `aria-label`, which names it for screen readers and agents.

### Props

| Property         | Type                              | Description                                   |
| ---------------- | --------------------------------- | --------------------------------------------- |
| `side`           | `left` or `right`                 | The side of the sidebar.                      |
| `variant`        | `sidebar`, `floating`, or `inset` | The variant of the sidebar.                   |
| `collapsible`    | `offcanvas`, `icon`, or `none`    | Collapsible state of the sidebar.             |
| `class`          | `ClassValue`                      | Classes for the element you write.            |
| `containerClass` | `ClassValue`                      | Classes for the fixed container inside it.    |

| Prop        | Description                                                  |
| ----------- | ------------------------------------------------------------ |
| `offcanvas` | A collapsible sidebar that slides in from the left or right. |
| `icon`      | A sidebar that collapses to icons.                           |
| `none`      | A non-collapsible sidebar.                                   |

The element you write is the outer one, and it holds a gap and a fixed container. `class` lands on the outer element. `containerClass` lands on the fixed container, which is `fixed` to the viewport and `h-svh` tall. With `collapsible="none"`, and on a viewport narrower than 768px, there is no container, and `class` is the one to use. To keep a sidebar inside a box, as the demo above does, give the box a transform such as `[transform:translateZ(0)]`, and set `containerClass="h-full"` on the sidebar and `class="h-full min-h-0"` on the provider.

:::callout

**Note:** If you use the `inset` variant, remember to wrap your main content in an element with `t0SidebarInset`.

:::

```angular-html showLineNumbers
<div t0SidebarProvider>
  <aside t0Sidebar variant="inset" aria-label="Main navigation"></aside>
  <main t0SidebarInset>
    <router-outlet />
  </main>
</div>
```

## useSidebar

There is no hook in Angular. The `SidebarProvider` directive holds the state, so inject it in a component inside the provider, or name it in the template with `#app="t0SidebarProvider"`.

```ts showLineNumbers
import { Component, inject } from '@angular/core';
import { SidebarProvider } from '@/components/ui/sidebar/sidebar';

@Component({
  selector: 'app-sidebar-state',
  template: `{{ sidebar.state().state }}`,
})
export class SidebarState {
  protected readonly sidebar = inject(SidebarProvider);
}
```

| Property             | Type                      | Description                                   |
| -------------------- | ------------------------- | --------------------------------------------- |
| `state().state`      | `expanded` or `collapsed` | The current state of the sidebar.             |
| `state().open`       | `boolean`                 | Whether the sidebar is open.                  |
| `setOpen`            | `(open: boolean) => void` | Sets the open state of the sidebar.           |
| `state().openMobile` | `boolean`                 | Whether the sidebar is open on mobile.        |
| `setOpenMobile`      | `(open: boolean) => void` | Sets the open state of the sidebar on mobile. |
| `state().isMobile`   | `boolean`                 | Whether the sidebar is on mobile.             |
| `toggle`             | `() => void`              | Toggles the sidebar. Desktop and mobile.      |

`state` is a signal, so a template or a `computed` that reads it updates when the sidebar opens or closes.

## SidebarHeader

Use the `t0SidebarHeader` directive to add a sticky header to the sidebar.

One element holds one ui-sdk part, so a menu button that opens a menu is the menu's trigger, with the look of a menu button as its class. Set `menuButton = sidebarMenuButtonVariants` in the component.

```angular-html showLineNumbers title="app-sidebar.ts"
<aside t0Sidebar aria-label="Main navigation">
  <div t0SidebarHeader>
    <ul t0SidebarMenu>
      <li t0SidebarMenuItem>
        <ng-container t0Menu>
          <button t0MenuTrigger data-sidebar="menu-button" [class]="menuButton()">
            Select Workspace
            <svg lucideChevronDown class="ml-auto" />
          </button>
          <div t0MenuContent>
            <div t0MenuItem value="acme">
              <span>Acme Inc</span>
            </div>
          </div>
        </ng-container>
      </li>
    </ul>
  </div>
</aside>
```

## SidebarFooter

Use the `t0SidebarFooter` directive to add a sticky footer to the sidebar.

```angular-html showLineNumbers
<aside t0Sidebar aria-label="Main navigation">
  <div t0SidebarFooter>
    <ul t0SidebarMenu>
      <li t0SidebarMenuItem>
        <button t0SidebarMenuButton><svg lucideUserRound /> Username</button>
      </li>
    </ul>
  </div>
</aside>
```

## SidebarContent

The `t0SidebarContent` directive is used to wrap the content of the sidebar. This is where you add your `t0SidebarGroup` elements. It is scrollable.

```angular-html showLineNumbers
<aside t0Sidebar aria-label="Main navigation">
  <div t0SidebarContent>
    <div t0SidebarGroup></div>
    <div t0SidebarGroup></div>
  </div>
</aside>
```

## SidebarGroup

Use the `t0SidebarGroup` directive to create a section within the sidebar.

A `t0SidebarGroup` has a `t0SidebarGroupLabel`, a `t0SidebarGroupContent` and an optional `t0SidebarGroupAction`, which goes on a `button` or an `a`.

```angular-html showLineNumbers
<div t0SidebarGroup>
  <div t0SidebarGroupLabel>Application</div>
  <button t0SidebarGroupAction>
    <svg lucidePlus /> <span class="sr-only">Add Project</span>
  </button>
  <div t0SidebarGroupContent></div>
</div>
```

To make a `t0SidebarGroup` collapsible, wrap it in a `t0Collapsible` and put a `t0CollapsibleTrigger` in its label.

```angular-html showLineNumbers
<div t0Collapsible [defaultOpen]="true" class="group/collapsible">
  <div t0SidebarGroup>
    <div t0SidebarGroupLabel>
      Help
      <button t0CollapsibleTrigger variant="ghost" size="icon-xs" class="ml-auto" aria-label="Toggle Help">
        <svg lucideChevronDown class="transition-transform group-data-open/collapsible:rotate-180" />
      </button>
    </div>
    <div t0CollapsiblePanel>
      <div t0SidebarGroupContent></div>
    </div>
  </div>
</div>
```

## SidebarMenu

The `t0SidebarMenu` directive is used for building a menu within a `t0SidebarGroup`. Put it on a `ul`, and `t0SidebarMenuItem` on each `li`.

```angular-html showLineNumbers
<ul t0SidebarMenu>
  @for (project of projects; track project.name) {
    <li t0SidebarMenuItem>
      <a t0SidebarMenuButton [href]="project.url">
        <svg [lucideIcon]="project.icon" />
        <span>{{ project.name }}</span>
      </a>
    </li>
  }
</ul>
```

## SidebarMenuButton

The `t0SidebarMenuButton` directive is used to render a menu button within a `t0SidebarMenuItem`.

It goes on a `button` or on an `a`, with an `href` or a `routerLink`, so the element you write decides whether it is a button or a link. Each is a ui-sdk Button, so an agent can press it by its text.

Use the `isActive` input to mark a menu item as active. `variant` is `default` or `outline`, and `size` is `default`, `sm` or `lg`.

```angular-html showLineNumbers
<a t0SidebarMenuButton href="#" isActive>Home</a>
```

## SidebarMenuAction

The `t0SidebarMenuAction` directive is used to render a menu action within a `t0SidebarMenuItem`. Add `showOnHover` to show it only while the pointer or the focus is in the item.

```angular-html showLineNumbers
<li t0SidebarMenuItem>
  <a t0SidebarMenuButton href="#">
    <svg lucideHouse />
    <span>Home</span>
  </a>
  <button t0SidebarMenuAction>
    <svg lucidePlus /> <span class="sr-only">Add Project</span>
  </button>
</li>
```

## SidebarMenuSub

The `t0SidebarMenuSub` directive is used to render a submenu within a `t0SidebarMenu`.

```angular-html showLineNumbers
<li t0SidebarMenuItem>
  <button t0SidebarMenuButton></button>
  <ul t0SidebarMenuSub>
    <li t0SidebarMenuSubItem>
      <a t0SidebarMenuSubButton href="#"></a>
    </li>
  </ul>
</li>
```

## SidebarMenuBadge

The `t0SidebarMenuBadge` directive is used to render a badge within a `t0SidebarMenuItem`.

```angular-html showLineNumbers
<li t0SidebarMenuItem>
  <button t0SidebarMenuButton></button>
  <div t0SidebarMenuBadge>24</div>
</li>
```

## SidebarMenuSkeleton

The `t0SidebarMenuSkeleton` component is used to render a skeleton for a `t0SidebarMenu`. Add `showIcon` to draw an icon before the text.

```angular-html showLineNumbers
<ul t0SidebarMenu>
  @for (item of [1, 2, 3, 4, 5]; track item) {
    <li t0SidebarMenuItem>
      <div t0SidebarMenuSkeleton></div>
    </li>
  }
</ul>
```

## SidebarTrigger

Use the `t0SidebarTrigger` component on a `button` to render a button that toggles the sidebar. Leave it empty: it draws its icon and is named "Toggle Sidebar". It takes the `variant`, `size` and `class` of a button.

To build your own trigger, inject the provider and call `toggle()`.

```ts showLineNumbers
import { Component, inject } from '@angular/core';
import { SidebarProvider } from '@/components/ui/sidebar/sidebar';

@Component({
  selector: 'app-custom-trigger',
  template: `<button (click)="sidebar.toggle()">Toggle Sidebar</button>`,
})
export class CustomTrigger {
  protected readonly sidebar = inject(SidebarProvider);
}
```

## SidebarRail

The `t0SidebarRail` directive is used to render a rail within a `t0Sidebar`. This rail can be used to toggle the sidebar. Put it on an empty `button`. It is a strip for the pointer only: it is out of the tab order, and an agent does not see it, since the trigger does the same.

```angular-html showLineNumbers
<aside t0Sidebar aria-label="Main navigation">
  <div t0SidebarHeader></div>
  <div t0SidebarContent>
    <div t0SidebarGroup></div>
  </div>
  <div t0SidebarFooter></div>
  <button t0SidebarRail></button>
</aside>
```

## Controlled Sidebar

Use the `open` input and the `openChange` output to control the sidebar.

```ts showLineNumbers
import { Component, signal } from '@angular/core';
import { Sidebar, SidebarProvider } from '@/components/ui/sidebar/sidebar';

@Component({
  selector: 'app-root',
  imports: [Sidebar, SidebarProvider],
  template: `
    <div t0SidebarProvider [(open)]="open">
      <aside t0Sidebar aria-label="Main navigation"></aside>
    </div>
  `,
})
export class App {
  protected readonly open = signal(false);
}
```

## Theming

We use the following CSS variables to theme the sidebar.

```css
:root {
  --sidebar: oklch(0.985 0 0);
  --sidebar-foreground: oklch(0.145 0 0);
  --sidebar-primary: oklch(0.205 0 0);
  --sidebar-primary-foreground: oklch(0.985 0 0);
  --sidebar-accent: oklch(0.97 0 0);
  --sidebar-accent-foreground: oklch(0.205 0 0);
  --sidebar-border: oklch(0.922 0 0);
  --sidebar-ring: oklch(0.708 0 0);
}

.dark {
  --sidebar: oklch(0.205 0 0);
  --sidebar-foreground: oklch(0.985 0 0);
  --sidebar-primary: oklch(0.488 0.243 264.376);
  --sidebar-primary-foreground: oklch(0.985 0 0);
  --sidebar-accent: oklch(0.269 0 0);
  --sidebar-accent-foreground: oklch(0.985 0 0);
  --sidebar-border: oklch(1 0 0 / 10%);
  --sidebar-ring: oklch(0.556 0 0);
}
```

## Styling

Here are some tips for styling the sidebar based on different states.

```angular-html
<aside t0Sidebar collapsible="icon" aria-label="Main navigation">
  <div t0SidebarContent>
    <div t0SidebarGroup class="group-data-[collapsible=icon]:hidden"></div>
  </div>
</aside>
```

An active menu button carries an empty `data-active` attribute, so match it with `peer-data-active`.

```angular-html
<li t0SidebarMenuItem>
  <button t0SidebarMenuButton></button>
  <button t0SidebarMenuAction class="peer-data-active/menu-button:opacity-100"></button>
</li>
```

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="sidebar-rtl" direction="rtl" previewClass="h-auto p-0"

## SidebarMenuHighlight

Add a `t0SidebarMenuHighlight` as the first child of a `t0SidebarMenu`. It draws the background of the active button, and glides when another button becomes active. shadcn/ui has no such part. A menu without it looks the same as before.

::preview name="sidebar-highlight" previewClass="h-auto p-0"

```angular-html showLineNumbers
<ul t0SidebarMenu>
  <li t0SidebarMenuHighlight></li>
  @for (page of pages; track page.url) {
    <li t0SidebarMenuItem>
      <a t0SidebarMenuButton [href]="page.url" [isActive]="page.url === current()">{{ page.name }}</a>
    </li>
  }
</ul>
```

Set `highlight` on the menu to choose what it follows.

| `highlight`         | The highlight is behind                                                                                          |
| ------------------- | ---------------------------------------------------------------------------------------------------------------- |
| `state`, by default | The active button                                                                                                |
| `hover`             | The button that the mouse or the focus reached last. The active button keeps a background of its own            |

With `hover` the highlight fades out when the mouse leaves the menu, also while one of the buttons has the focus, and when the focus leaves it. The button with the focus keeps its focus ring.

A highlight belongs to one menu. It does not glide to a button of another `t0SidebarMenu` or of a `t0SidebarMenuSub`: it fades out there, and the highlight of the other menu fades in. With reduced motion, or with the motion level at `none`, it moves at once.

Its color is `--sidebar-accent`, as that of an active button. To change it, write the background on the highlight. The text color stays on each button. Give the button the same background under the mouse, so that a press fills it at once, and fade its text otherwise, so that the text is readable until the highlight is there:

```angular-html
<li t0SidebarMenuHighlight class="bg-sidebar-primary"></li>
<li t0SidebarMenuItem>
  <a
    t0SidebarMenuButton
    href="#"
    isActive
    class="data-active:text-sidebar-primary-foreground data-active:hover:bg-sidebar-primary data-active:hover:text-sidebar-primary-foreground not-hover:transition-[width,height,padding,color] duration-motion-moderate ease-motion-in-out"
  >Home</a>
</li>
```

### Sub Menus

A `t0SidebarMenuSub` takes a highlight and the `highlight` input in the same way. To move the height of a sub menu when it opens and closes, write `class="motion-collapse"` on the collapsible panel around it. The panel then fades too, so the text in it is not cut at its edge.

```angular-html showLineNumbers
<div t0CollapsiblePanel class="motion-collapse">
  <ul t0SidebarMenuSub>
    <li t0SidebarMenuHighlight></li>
    <li t0SidebarMenuSubItem>
      <a t0SidebarMenuSubButton href="#" isActive>Invoices</a>
    </li>
  </ul>
</div>
```

## Changelog

### RTL Support

The sidebar places itself by the `data-side` attribute of its container, so a sidebar with `side="right"` sits on the right in both directions. It takes no `dir` input. It reads the direction from the `dir` attribute of the page or of an element around it, and the mobile sheet does too, since it opens in the browser's top layer from where it is written:

```angular-html
<div dir="rtl">
  <div t0SidebarProvider>
    <aside t0Sidebar side="right" aria-label="Main navigation"></aside>
  </div>
</div>
```

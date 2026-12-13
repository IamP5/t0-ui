# t0-ui

t0-ui is a set of Angular components that the shadcn CLI copies into an app. After the copy, the files belong to the app and you can edit them. ui-sdk (`@ui-sdk/angular`) supplies the behavior, the keyboard support, and the ARIA attributes. The copied files add Tailwind classes, theme tokens, and motion.

The registry is served from {{url}}.

## Set up an app

The app needs Angular 21 or 22 and Tailwind CSS 4.

1. Add the path alias to `compilerOptions` in `tsconfig.json`: `"paths": { "@/*": ["./src/*"] }`.
2. Run `npx shadcn@{{shadcn}} add {{url}}/r/init.json --overwrite`.

The second step replaces `src/styles.css`. Move any styles you need to keep into another file first. The step also writes `components.json`, `src/styles/motion.css`, `src/styles/typeset.css`, and `src/app/lib/utils.ts`.

## Styles

A style is the look of the components: their spacing, radius, borders and shadows. t0 has the styles of shadcn/ui: {{styles}}. The default is `{{style}}`. A style does not change the colors or the font. Those come from the theme.

- Each style is a full registry at `{{url}}/r/styles/{{base}}-<style>/`. `{{url}}/r/` serves the `{{style}}` style.
- `style` in `components.json` names the style of the app, such as `{{base}}-{{style}}`. `@t0/<name>` is the item of that style.
- To set up an app in another style, run step 2 with `{{url}}/r/styles/{{base}}-<style>/init.json`.
- To change the style of an app later, change `style` in `components.json`, then add each component again with `--overwrite`. That replaces the copied files, so save any edit you made to them first.

## Icons

The components draw their icons with Lucide, from `@lucide/angular`. An icon is an attribute on an `<svg>` that you write: `<svg lucideCheck class="size-4" />`, with `LucideCheck` in the `imports` of your component. The examples in this guide draw Lucide.

The registry also serves every style with the icons of Tabler, Hugeicons, Phosphor and Remix Icon, which are the other icon libraries of shadcn/ui.

- Each library has a folder inside the folder of a style: `{{url}}/r/styles/{{base}}-<style>/<library>/`, where `<library>` is `tabler`, `hugeicons`, `phosphor` or `remixicon`. The folder of the style itself draws Lucide.
- To set up an app with another library, run step 2 with `{{url}}/r/styles/{{base}}-<style>/<library>/init.json`. It writes `"iconLibrary": "<library>"` in `components.json` and sends `@t0` to that folder, so `@t0/<name>` is the item with those icons.
- To change the library of an app later, change `iconLibrary` and the address of `@t0` in `components.json`, then add each component again with `--overwrite`. The shadcn CLI does not rewrite the icons of an Angular file.
- A component of such a folder imports each icon from the package of its library and draws it with `Icon` from `@/app/lib/icon`: `<svg [t0Icon]="IconCheck" class="size-4" />`. To draw another icon of the library, copy an import from a component file, change the file or the name of the icon, and hold the icon in a field of your component. Read `src/app/lib/icon.ts` for what each library draws.
- A class sizes and colors an icon of any library: `size-4`, `text-muted-foreground`.

## Add a component

Run `npx shadcn@{{shadcn}} add @t0/<name>`. The CLI writes `src/app/components/ui/<name>/<name>.ts` and installs the npm packages and the other items that the file imports.

Import the classes from the copied file and list them in the `imports` of your component:

```ts
import { Button } from '@/app/components/ui/button/button';
```

To learn the inputs and outputs of a part, read the copied file. For behavior, read `node_modules/@ui-sdk/angular/docs/llms.txt`, then the page for that component in `docs/components/`. Read the page before you use an input that the example below does not show. Do not read `node_modules/@ui-sdk/*/dist`.

## Components

Every part is an attribute on an element that you write. A selector that names an element, such as `button[t0Button]`, works only on that element. The example under each table is the template of a demo that the docs app compiles, so you can copy it.

{{components}}

## Rules for templates

- Put a root that has no element of its own on `<ng-container>`, for example `<ng-container t0Dialog>`. The child parts find the root through injection.
- Put one t0 part on each element. The exception is `t0TooltipTrigger`, which can share an element with `t0Button` or another trigger.
- Pass your classes with `class`. A class of yours replaces every class of the component that sets the same property in a state your class covers, whatever variant the component's class has: `gap-0` replaces `gap-4` and `has-data-[size=xs]:gap-2`, and `hover:bg-accent` replaces `dark:hover:bg-input/50` and leaves `bg-background`. The component does this with `override` from `lib/utils.ts`. It keeps a class that also sets another property, as `data-[size=lg]:size-10` does against `h-8`, and a class for a state yours does not name. To win there, write the same variant: `[a]:hover:bg-transparent` replaces `[a]:hover:bg-muted`. `cn` merges your own lists and has none of this.
- Give a trigger or a close part the look of a button with `variant` and `size`, for example `<button t0DialogTrigger variant="outline">`. Without `variant` the element has no button styles.
- Give every control an accessible name: visible text, a `<label>`, or `aria-label` on an icon button. An agent finds a control by this name, and a name matches every name that holds its words. "Tip" and "Custom tip" both answer to "Tip", so give each control a word the others lack.
- Name an item or a tab with its visible text. ui-sdk ignores `aria-label` on an item. On a tab with text, a screen reader says the `aria-label` and an agent reads the text, so leave it off. Give an icon-only tab an `aria-label`: an agent and a screen reader both name the tab by it.
- Make every button in a template a `t0Button`, submit buttons included. An agent that reads the page through ui-sdk sees only ui-sdk parts, so it cannot press a plain `<button>` or fill a plain `<input>`.
- Mark what an agent must not do alone with one of three attributes. ui-sdk reads no other mark.
  - `data-agent-confirm="<what it does>"` goes on a control that deletes, pays or sends. Write the sentence for the person who is asked, such as "Deletes the project and all its files". In a confirm dialog, put the attribute on the button that confirms, not on the trigger.
  - `data-agent-secret` goes on a field that an agent may fill and must never read. Password and one-time-code fields are secret already.
  - `data-agent-hidden` goes on a region that an agent must not see, such as recovery codes.
- Do not add `role`, `aria-*` state, or keyboard handlers that ui-sdk already sets.
- Style a state with the attributes that ui-sdk sets, such as `data-open:`, `data-pressed:`, and `aria-invalid:`. Do not toggle state classes from TypeScript.

## Popups

{{popups}} content stays in the page while it is closed, hidden. Wrap what is inside the content in `<ng-container *t0PopupLazy>` so that Angular renders it on the first open. `PopupLazy` comes from `@/app/lib/popup`.

To control a popup from code, bind `[open]` and `(openChange)` on the root. To stop a change, call `$event.cancel()` in `(beforeOpenChange)`.

An open popup renders in place, in the top layer of the browser. It is not moved to the end of `<body>`. Three rules follow:

- Do not add a `z-index` class to fix stacking. The top layer is above every `z-index`.
- A rule that a parent sets on its children also matches an open popup among those children. `*:w-full` on the parent stretches the popup. Write `*:not-[[popover]]:w-full`, or put the class on each child.
- Keep a popup outside a clickable card or a link. A click inside the popup bubbles to the element around it.

`data-side` on popup content is always `top`, `bottom`, `left`, or `right`, also when you set `side` to `start` or `end`. Style a side with `data-[side=left]:`, not with a logical name.

## Forms

{{forms}} work with Angular Signal Forms. Bind a field with `[formField]`. No adapter is needed. The field example above shows the binding and the error message.

## Theme

Colors are CSS variables with the shadcn names, such as `--background`, `--primary`, and `--ring`. `:root` holds the light values and `.dark` holds the dark values. Use the Tailwind utilities that read them, such as `bg-primary` and `text-muted-foreground`. Do not write a color value in a component.

- To switch to dark mode, add the `dark` class to `<html>`.
- To install a ready theme, run `npx shadcn@{{shadcn}} add @t0/theme-<name>`. The names are in the item list below.
- To build a theme, open {{url}}/create. Pick the values, then copy the CSS into `src/styles.css`.
- A theme made for shadcn works here, because the variable names are the same.

## Motion

Components animate with the `motion-*` utilities from `src/styles/motion.css`. Every utility reads CSS variables that start with `--motion-`.

- To change all motion in a subtree, set `data-motion` to `none`, `subtle`, `default`, or `expressive` on an ancestor.
- To scale all motion, set `--motion-speed` or `--motion-intensity` on an ancestor. A speed of 2 doubles every duration. An intensity of 0.5 halves every distance, scale change, and blur.
- To change one element, set a variable on that element, for example `class="[--motion-duration:400ms]"`.
- Do not write a duration or an easing value in a component. Use a token, such as `var(--motion-duration-fast)`.
- Do not add a `transition-*` utility next to `motion-presence`, `motion-effects`, or `motion-press`. These utilities set `transition` themselves.
- Do not handle reduced motion in a component. `motion.css` turns movement into a fade when the system asks for reduced motion.

| Utility | Use |
| --- | --- |
| `motion-presence` | Enter and exit for a part that ui-sdk shows and hides. Add `motion-fade`, `motion-zoom`, `motion-slide`, or `motion-blur` to choose what changes |
| `motion-slide-from-{top,bottom,left,right,start,end}` | A slide with a fixed direction |
| `motion-effects` | Opacity and color changes, with no movement |
| `motion-collapse` | Height of an accordion panel or a collapsible panel |
| `motion-press` | Press feedback on a control |
| `motion-indicator` | The sliding indicator of tabs |
| `motion-stagger` | A delay that grows for each child |
| `motion-enter`, `motion-leave` | For `animate.enter` and `animate.leave` on an element that Angular control flow adds and removes |
| `shimmer` | A highlight that sweeps across text while work is in progress. Set `--shimmer-duration`, `--shimmer-color`, `--shimmer-spread` or `--shimmer-angle` on the element to change it. It stops under reduced motion |
| `scroll-fade`, `scroll-fade-x`, `-y`, `-t`, `-b`, `-l`, `-r`, `-s`, `-e`, `scroll-fade-<size>`, `scroll-fade-none` | A fade at the ends of a scroller, on the element that scrolls: both axes, one axis or one edge. An end fades only while content lies beyond it. Set `--scroll-fade-size`, or write a sized form such as `scroll-fade-b-8`, to change its depth |
| `no-scrollbar` | Hides the scrollbar of a scroller. The content still scrolls |

Do not put `animate.leave` on a t0 part. ui-sdk keeps the element until its CSS transition ends.

## Typeset

To style rendered markdown or long text, add `class="typeset typeset-docs"` to the container. The presets are `typeset-docs`, `typeset-article`, and `typeset-chat`. To adjust one container, set `--typeset-size`, `--typeset-leading`, or `--typeset-flow` on that container. A t0 component inside the text keeps its own styles.

## Names that differ from shadcn/ui

t0-ui uses the part names of ui-sdk, so each part matches its page in the ui-sdk docs and its `data-slot` value in the page. If you know the React components of shadcn/ui, map the names with this table.

| shadcn/ui | t0-ui |
| --- | --- |
{{names}}
| `render={<Button variant="outline" />}` or `asChild` on a trigger | `variant="outline"` on the trigger element |
| `DialogPortal`, `TooltipProvider`, and other portal and provider parts | None. Leave them out |
| `className` | `class` |

## Registry items

Add an item with `npx shadcn@{{shadcn}} add @t0/<name>`.

{{items}}

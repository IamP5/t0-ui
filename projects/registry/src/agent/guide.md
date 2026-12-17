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
- To build a theme, open {{url}}/create. Pick the values and click Get Code. In a new app, run the command it shows in place of step 2. In an app that is set up, copy the CSS into `src/styles.css`.
- A theme made for shadcn works here, because the variable names are the same.

## Motion

Components animate with the `motion-*` utilities from `src/styles/motion.css`. Every utility reads CSS variables that start with `--motion-`.

- To change all motion in a subtree, set `data-motion` to `none`, `subtle`, `default`, or `expressive` on an ancestor.
- To scale all motion, set `--motion-speed` or `--motion-intensity` on an ancestor. A speed of 2 doubles every duration. An intensity of 0.5 halves every distance, scale change, and blur.
- To change one element, set a variable on that element, for example `class="[--motion-duration:400ms]"`.
- Do not write a duration or an easing value in a component. Use a token, such as `var(--motion-duration-fast)`.
- Do not add a `transition-*` utility next to a `motion-*` utility that moves an element, such as `motion-presence`, `motion-effects`, `motion-press`, or `motion-morph`. These utilities set `transition` themselves.
- `motion-presence`, `motion-effects`, `motion-press`, `motion-morph`, and `motion-follow` work together on one element. `motion-collapse`, `motion-indicator`, `motion-fold`, `motion-wipe`, `motion-draw`, `motion-reveal`, `motion-swap`, and `motion-roll` each need an element of their own.
- To set the place of an element in a stagger, set `--motion-index` on it, counted from 0: `[style.--motion-index]="i"`. An element waits by its index, up to `--motion-stagger-max`. To set the wait itself, set `--motion-delay`, such as `[--motion-delay:100ms]`. `--motion-speed` scales both.
- Do not handle reduced motion in a component. `motion.css` turns movement into a fade when the system asks for reduced motion.

| Utility | Use |
| --- | --- |
| `motion-presence` | Enter and exit for a part that ui-sdk shows and hides. Add `motion-fade`, `motion-zoom`, `motion-slide`, or `motion-blur` to choose what changes |
| `motion-slide-from-{top,bottom,left,right,start,end}` | A slide with a fixed direction |
| `motion-effects` | Opacity and color changes, with no movement. A `translate-*` or a `rotate-*` beside it changes at once: use `motion-morph` |
| `motion-collapse` | Height of an accordion panel or a collapsible panel |
| `motion-press` | Press feedback on a control |
| `motion-morph` | A change of width, height, grid tracks, `clip-path`, corner radius, `translate`, or `rotate` on an element that stays. It never overshoots |
| `motion-fold` | An element that opens to the height of its one child and closes to nothing, by its own `data-open`. Put padding inside that child |
| `motion-wipe` | Shows an element from the start edge to the end edge. `--motion-wipe-amount`, from 0 to 1, shows a part of it |
| `motion-draw` | Draws an SVG path. Write `pathLength="1"` on the path. `--motion-draw-amount`, from 0 to 1, draws a part of it |
| `motion-reveal` | Fades and moves content in when it scrolls into view. Put `t0InView` from `@/app/lib/in-view` on the same element |
| `motion-swap` | Cross-fades children in one place. The child with `inert` or `data-swap="out"` is out. For a child that a variant hides, write `motion-swap-out` with the variant, such as `dark:motion-swap-out` |
| `motion-indicator` | The sliding indicator of tabs |
| `motion-stagger` | A delay that grows for each child |
| `motion-enter`, `motion-leave` | For `animate.enter` and `animate.leave` on an element that Angular control flow adds and removes |
| `motion-shake`, `motion-pop` | One short movement each time the utility starts to apply, so write it with a variant, such as `data-shake:motion-shake` |
| `motion-pulse`, `motion-spin` | A loop that fades, and a loop that turns. `data-paused` pauses one. Under reduced motion the pulse stops and the spinner still turns |
| `motion-marquee` | Moves a track that holds its content twice by half its length, without end. Add `data-orientation="vertical"` for an upward track. `data-paused` pauses it, and it stops under reduced motion |
| `motion-roll` | Moves a column of equal rows to the row at `--motion-roll-index`. `--motion-roll-count` is the number of rows, 10 unless you set it |
| `motion-follow` | Places an element at `--motion-x`, `--motion-y`, and `--motion-rotate`, and glides to a new place. It follows at once under `data-dragging`, `data-settling`, and `data-instant` |
| `shimmer` | A highlight that sweeps across text while work is in progress. Set `--shimmer-duration`, `--shimmer-color`, `--shimmer-spread` or `--shimmer-angle` on the element to change it. It stops under reduced motion |
| `scroll-fade`, `scroll-fade-x`, `-y`, `-t`, `-b`, `-l`, `-r`, `-s`, `-e`, `scroll-fade-<size>`, `scroll-fade-none` | A fade at the ends of a scroller, on the element that scrolls: both axes, one axis or one edge. An end fades only while content lies beyond it. Set `--scroll-fade-size`, or write a sized form such as `scroll-fade-b-8`, to change its depth |
| `no-scrollbar` | Hides the scrollbar of a scroller. The content still scrolls |

Do not put `animate.leave` on a t0 part. ui-sdk keeps the element until its CSS transition ends.

Choose a utility by what changes. Opacity and color take `motion-effects`. A place takes `motion-presence`, `motion-enter`, or `motion-follow`, whose spring may pass its target. A size or a shape takes `motion-morph`, which never does.

These helpers do what CSS cannot do alone. Add one with `npx shadcn@{{shadcn}} add @t0/<name>`, and import it from `@/app/lib/<name>`. Each one follows the motion level and reduced motion, so do not check either yourself.

| Item | Use |
| --- | --- |
| `presence` | `t0Presence` plays the enter and the exit of an element that Angular adds and removes. `presenceList` does it for the rows of a list. Do not use it on a t0 part that opens and closes itself |
| `auto-size` | `t0AutoSize` moves a wrapper to the size of its one child. Write `class="motion-morph flow-root overflow-clip"` on the wrapper |
| `in-view` | `t0InView` with `motion-reveal` shows content when it scrolls into view. `t0Stagger` and `t0StaggerItem` delay each item of a list |
| `highlight` | `t0Highlight`, `t0HighlightItem`, and `t0HighlightIndicator` draw one indicator that glides between options. `t0Tabs` has its own |
| `flip` | `t0Flip` and `t0FlipItem` move the items of a list to their new places. `injectViewTransition()` runs a change of the whole page |
| `text` | `t0TextSplit` lets the words of a text enter one after another. `t0CountUp` counts to a new number |
| `gesture` | `t0Drag`, `t0Hold`, and `t0Scrub`, for an element that is no t0 part. Give each one a name with `aria-label` or its text. Add a button that calls `moveTo()` of the drag, and answer a short press of a held button with another way to confirm |
| `spring` | `animateSpring` moves a number on the spring that `springOf(element)` reads. Stop it when the element goes away |
| `motion-policy` | `injectMotion()` and `motionOf(element)` give the motion settings to a script. If you change `data-motion` or `--motion-speed` from code, dispatch `new Event('t0-motion-change')` on `<html>` after it |

{{url}}/motion shows every utility and every helper live, with the rules for gestures. The rules for a component of the t0-ui repo itself are in its file `projects/registry/src/agent/motion.md`.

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

# Motion

Read this before you give a component, a block or an example a motion, or change one. It holds the rules for a file under `projects/registry/src`. What each utility does is in the table under "Motion" of [guide.md](guide.md), which an app gets too. The docs page `/motion` draws every utility and every helper live.

## Pick by what changes

Take the first row that fits. The utility brings the timing of its role.

| What changes | Utility | Role |
| --- | --- | --- |
| Color, border color or shadow on hover, focus or a state | `motion-effects` | effects |
| A control under a press | `motion-press`. It also transitions the colors | press down, spatial back |
| A part that ui-sdk shows and hides: a popup, an overlay | `motion-presence` with `motion-fade`, `motion-zoom`, `motion-slide` or `motion-blur` | spatial in, exit out |
| An element that Angular adds and removes | `t0Presence` of `@/lib/presence` with the same utilities. `animate.enter="motion-enter"` and `animate.leave="motion-leave"` where nothing has to hold focus or turn back halfway | spatial in, exit out |
| The width, the height, the corners or the grid tracks of an element that stays | `motion-morph` | morph |
| A `rotate-*` or a `translate-*` that a state sets: a chevron, a card that lifts, a key that sinks | `motion-morph`. No other driver moves them | morph |
| A wrapper whose content grows and shrinks | `t0AutoSize` of `@/lib/auto-size` with `motion-morph flow-root overflow-clip` | morph |
| A panel that opens to its content | `motion-collapse` on a part of ui-sdk that measures its panel, such as an accordion. Else `motion-fold` | collapse |
| One of two states in the same place, such as an icon or a label | `motion-swap` on the container | effects, with a small zoom |
| A part of a shape, from the start edge | `motion-wipe` | morph |
| An SVG line | `motion-draw`, with `pathLength="1"` | morph |
| The chosen option of a list | `motion-indicator` where ui-sdk has an indicator: tabs, a segmented control. Else `t0Highlight` of `@/lib/highlight` | morph |
| The place of list items after a sort, a filter or a drop | `t0Flip` of `@/lib/flip` | spatial |
| Content that scrolls into view | `motion-reveal` with `t0InView` of `@/lib/in-view` | spatial |
| A number or a text | `t0CountUp` and `t0TextSplit` of `@/lib/text`. `motion-roll` for one digit | |
| An element under a pointer | `motion-follow` with `t0Drag` of `@/lib/gesture` | spatial |
| A refused input, a mark that was just set | `motion-shake`, `motion-pop`, each behind a variant | |
| Work in progress | `motion-spin`, `motion-pulse` | |

The four drivers differ in what they give a time. `motion-effects`, `motion-press` and `motion-presence` fade opacity and colors and move `transform` and `scale`. `translate`, `rotate`, a size and a shape change at once beside them. `motion-morph` gives those a time too, and `motion-follow` gives one to `translate` and `rotate`. So `motion-effects data-open:rotate-180` turns a chevron with no motion and `motion-morph data-open:rotate-180` turns it on its way. Turn the chevron of a button by the state of that button, `group-aria-expanded/button:rotate-180`. `in-data-open:` also matches a dialog or a panel around it.

A spring may pass its target, so it is for a place in the open. A size that passes its target shows what is behind it, and an indicator that does leaves its track, so both take morph timing, which never does. Opacity and color take effects timing.

## Rules

`scripts/conventions.ts` and `scripts/motion-census.test.ts` check the first four.

1. **Never write a literal duration, delay or easing.** No `duration-200`, no `duration-(--x)`, no `ease-out`, no `animate-pulse`. Only a token follows the motion level. To change the timing of one element, set its knob: `[--motion-duration:var(--motion-duration-slow)]`.
2. **Never write a transition beside a driver.** `motion-presence`, `motion-effects`, `motion-press` and `motion-morph` set `transition` for opacity, transforms, size, shape and colors. They can share an element, also with `motion-follow`. `buttonVariants` and `ButtonStyle` hold `motion-press`, so a part with the look of a button has a driver.
3. **Give these an element of their own**, with no driver and no `transition-*`, also none behind a variant: `motion-fold`, `motion-wipe`, `motion-draw`, `motion-reveal`, `motion-roll`, `motion-swap`, `motion-collapse`, `motion-indicator`. Each writes the transition of its own properties. `motion-follow` may stand beside a driver and never beside a `transition-*`.
4. **Never write `motion-reduce:` or `motion-safe:`.** `motion.css` handles reduced motion in one place.
5. **A token does not know about reduced motion.** `duration-motion-effects` with `ease-motion-effects` is for a look that no utility covers, such as `backdrop-filter`. A place or a size that changes needs a utility, or it still moves under reduced motion.
6. **Style the attribute ui-sdk sets**, such as `data-open`, `data-starting-style` or `data-pressed`. Do not toggle a class from TypeScript.
7. **Never put `t0Presence` or `animate.leave` on a part of ui-sdk that shows and hides itself.** It writes the same attributes and waits for the same transition.
8. **Put one animation on an element.** `motion-shake`, `motion-pop`, `motion-pulse`, `motion-spin`, `motion-marquee`, `motion-enter`, `motion-leave` and `shimmer` all write `animation`, and the last one wins.

A part that is a port of shadcn's has its timing in the source or in the style rule. Read its row in `verification/motion/census.json` first, and print it with `pnpm exec tsx scripts/motion-census.ts <folder>`. Where the style rule holds a `transition-*` token, do not add a driver. Write the whole list in the source instead, such as `transition-[color,box-shadow] duration-motion-effects ease-motion-effects`, and record it under `classDifferences` of the meta file.

## Who owns which transform

Each of these writes one CSS property, so they add up on one element as long as no two of them share a property.

| Property | Written by |
| --- | --- |
| `transform` | `motion-presence`, `motion-effects` and `motion-morph` with the zoom and the slide of an enter or an exit, and `motion-enter` and `motion-leave` |
| `scale` | `motion-press`, `motion-pop`, and `motion-swap` on its children |
| `translate` | `motion-follow`, `t0Flip` while it glides, `motion-shake`, `motion-reveal`, `motion-roll`, `motion-marquee` |
| `rotate` | `motion-follow`, `motion-spin` |

- A `scale-*`, `translate-*` or `rotate-*` utility writes the same property as its row. `scale-95` on a button is gone while the button is pressed, and `translate-x-2` on a flip item is gone while it glides.
- An item of a `t0Flip` list takes no `t0Drag`. The list lets go of an item that has `data-dragging` or `data-settling`.
- Where two need the same property, nest two elements.

## Stagger and loops

- The place in a stagger is `--motion-index`, from 0, on the element that has the utility: `[style.--motion-index]="i"`. It does not inherit. `--motion-stagger-max` caps the delay. `motion-stagger` on the parent counts its children where the browser can, and `t0Stagger` counts in every browser. `--motion-delay` on an element replaces its place. Both follow `--motion-speed`, so nothing waits at level none, nor under `data-instant`.
- A loop that goes on for more than 5 seconds needs a way to pause it. `data-paused` pauses `motion-pulse`, `motion-spin` and `motion-marquee`.
- `motion-shake` and `motion-pop` also play when the page loads, unless a variant holds them back: `data-shake:motion-shake`.

## Motion in a script

Write a script only for a value that follows a pointer or has to keep its speed. Everything else is CSS.

- `motionOf(element)` of `@/lib/motion-policy` gives the mode. `full` moves. `still` is reduced motion: put a place or a size there at once, and let opacity and color fade. `instant` is level none or speed 0: change everything at once. Read it when the motion starts, not on each frame and not in a constructor.
- `springOf(element, 'spatial' | 'morph')` with `animateSpring` of `@/lib/spring` moves a number. The spring is a jump in the modes `still` and `instant`, and `onRest` is then called before `animateSpring` returns. Velocity is in units per millisecond. Stop it in `DestroyRef.onDestroy`.
- Set `data-settling` on an element with `motion-follow` while a script writes `--motion-x` on each frame. Else the transition of the utility lags behind the script.
- A part that makes the element with focus `inert` or removes it moves focus first. An element that comes in through a transition of `visibility`, as in `motion-swap`, refuses focus on its first frame, so finish that transition, as `#keepFocus` of `ui/action-swap/action-swap.ts` does.
- Do not write a spring, a velocity tracker, a rubber band or a drag of your own. `solveSpring`, `createVelocityTracker`, `rubberBand`, `bindDrag`, `bindHold` and `createReorder` are in ui-sdk.
- On the server, and in a page without scripts, the content is visible and at its final size. Never hide content in the template for a script to show it.
- Ask `supports(feature)` of `@/lib/motion-policy` before you use a browser feature that not every engine has.
- A change of `data-motion` or `--motion-speed` has no event in the browser. Code that makes one dispatches `new Event('t0-motion-change')` on `document.documentElement` after it.

## An indicator behind the chosen item

`ToggleGroupIndicator` of `ui/toggle-group/toggle-group.ts` is the model for a part that hosts `HighlightIndicator`.

- The indicator is one more child of its container. Where the items use `first:` or `last:`, write it as the first child, and give the first item its corners and its border back with `[&:first-child+…]` on the indicator.
- The item drops its own chosen background while the indicator is behind it, and keeps the one it has under the mouse: `data-highlight-target:data-pressed:not-hover:bg-transparent`. Without `not-hover:` a press empties the item until the indicator arrives.
- An item with `motion-press` is measured while it is pressed. Give it `[--motion-press-scale:1]` while the highlight works.
- Fade the indicator with a disabled chosen item: `has-[~[data-highlight-target][data-disabled]]:opacity-50`.
- An indicator in another color needs another text color on the item. The docs and the agent page name both classes.

## Gestures

- Look for the part of ui-sdk first: a slider, a drawer, a toast, a carousel, a split view, a sortable list and a number field have their gesture. `t0Drag`, `t0Hold` and `t0Scrub` are parts of ui-sdk too, so none shares an element with another part.
- A release goes to the snap point nearest to where the speed would carry the element, and the spring starts at that speed. To send it elsewhere, as a dismissal does, call `moveTo()` in the `(dragEnd)` handler. Skip that when `canceled` is true.
- Every gesture works from the keyboard, and the directives have the keys. Give the element an `aria-label`, and the page a plain button that calls `moveTo()`, because a screen reader does not always pass the arrow keys on.
- A gesture inside another one has the press to itself: a `t0Scrub` in a panel with `t0Drag` moves the number and not the panel.
- A hold never takes less than 400 ms, at any level and any speed. It prevents a mistake and is not a motion. Answer the short press, `(click)`, with another way to confirm. Where the action cannot be undone, write `data-agent-confirm="<what it does>"`.
- `x` is physical: right is positive in right to left too. Only `t0Scrub` flips.

## Known limits

ui-sdk moves three parts in a script that reads only the reduced motion setting of the system, so they still move under `data-motion="none"` and `data-motion="reduced"`: the slides of a carousel, a scroll picker, and a scroll area that scrolls to its end. `KNOWN_GAPS` of `verification/motion/policy.test.ts` lists them, and each is tested to still move. When you fix one, take its entry out. Never add one.

A drawer follows the level: `ui/drawer/drawer.ts` passes the spring of the level to ui-sdk as `physics`. Another popup shown as a sheet, such as a popover with `presentation="sheet"`, has no such input and still slides at every level.

## Check it

```bash
pnpm verify <name> --prove
pnpm exec vitest run -c vitest.packages.config.ts scripts/conventions.test.ts scripts/motion-census.test.ts
```

Then look at it at the four levels and with "Preview reduced motion" on `/motion`, whose settings drive the whole docs site. `verification/motion/README.md` says how to test a motion in a real browser. jsdom has no layout, no transition and no `Element.animate`, so a spec can check only the attributes and the final state.

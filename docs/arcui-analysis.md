# ArcUI analysis

Written on 13 December 2026 for the branch `feat/arc-motion`. It covers the 146 free items of ArcUI: 124 components and 22 blocks.

**License.** ArcUI's free items are MIT, Copyright 2026 Elia Kuratli. The Pro items are licensed separately. They were not read and not reconstructed, and nothing in this document or in the plan is based on their source.

## 1. Summary

ArcUI is a React library of components and blocks with CSS modules and the Motion library. Its components cover much of the same ground as shadcn's. What it adds is mostly in how a change is shown.

What ArcUI does that t0-ui did not:

- **One highlight that glides between options.** t0-ui had this in tabs only. ArcUI has it in toggle groups, menus, selects, pagination and the command palette.
- **Content that swaps in place.** A label, an icon or a message cross-fades inside a fixed box, where t0-ui replaced it in one frame.
- **Size that follows content.** A button, a panel or a list moves to its new width or height.
- **Numbers that roll** and text that reveals in parts.
- **Motion on first view**, for charts, counters and sections.
- **Gestures of its own**: swipe on a row, hold to confirm, a card stack, reordering, image compare.
- **Items t0-ui has no version of.** The analysis rated 49 components and 27 blocks as new, such as a timeline, a tree view, a gauge and a notification list.

What t0-ui already had, and keeps: motion tokens with four levels, one central rule for reduced motion, springs compiled to CSS, and the gestures of ui-sdk's drawer, toast, slider and carousel.

**The decision.** Take the behavior and write it again for Angular on ui-sdk. Copy no ArcUI code, and add neither the Motion library nor any other npm dependency. The look stays with shadcn's eight styles. ArcUI's fonts, colors and focus rules are not adopted. The plan has four parts:

| Part | Size |
| --- | --- |
| Motion layer | New tokens, 14 utilities in `motion.css`, and 9 files in `projects/registry/src/lib` |
| Upgrades | 50 existing components, some with a new demo only and a few to confirm without a change |
| New components | 45, in three waves |
| Blocks | 26 new, and one task for the login, signup and dashboard blocks that exist |

Extra parts are optional, so a component that does not use them looks as it did. Some upgrades do change a default, such as the button's pending swap, and each is recorded.

**Where it stands.** The motion layer exists in this worktree and is not committed. No component and no block has been changed or added yet. The tables in section 4 describe the plan and not finished work.

**For the owner to decide:** the eight items the plan has no task for (section 4), whether a selected-state indicator may overshoot (section 2), and the permissions listed in section 6.

## 2. Motion principles and tokens

### Principles

These come from ArcUI's motion guide. The last column says what t0-ui does with each.

| ArcUI's principle | In t0-ui |
| --- | --- |
| Motion shows cause and effect. Remove one that explains nothing | Adopted |
| Animate transform and opacity, with a short blur. Animate a size only when the size is the information | Adopted. A size takes the morph role |
| A control that reports state does not overshoot | Adopted for sizes and values. Open for indicators, see below |
| An exit is faster than its entrance and travels about half as far | Adopted: `--motion-exit-ratio` 0.75 and `--motion-exit-travel` 0.5 |
| A press scales to about 0.97, but not on an element that anchors a popup | Adopted in `motion-press`, which skips `[aria-haspopup]` |
| Anything the user can reverse can be interrupted | Adopted. CSS transitions turn back from where they are, and scripted springs keep their speed |
| The animated element stays mounted | Adopted |
| At most one staged entrance per page, and loops only for live status | Adopted as guidance. `marquee` is the exception, and has a pause control |
| Each animation has a path for reduced motion | Already central in t0-ui. ArcUI does it in each component |

t0-ui has three modes. `full` moves. `still` is reduced motion: places and sizes change at once, and opacity and color still fade. `instant` is level none or speed 0: everything changes at once. CSS and scripts read the same variables.

### Token mapping

ArcUI publishes two sets of values. Its site registry (`uiarc.dev/r/arc-motion-tokens.json`) has the shorter times. Its GitHub repository, at commit `8302b52`, has the longer ones. Its motion guide has the longer times with some bounce on top, while both token files have none. The table shows the site first and GitHub second. We could not tell which is current, so t0-ui matches roles and copies no numbers.

| ArcUI | Site / GitHub | t0-ui | Note |
| --- | --- | --- | --- |
| `duration.instant` | 100 / 120 ms | `--motion-duration-instant`, 100 ms | Also the press role |
| `duration.fast` | 150 / 160 ms | `--motion-duration-fast`, 150 ms | Also the effects role |
| `duration.exit` | 140 / 180 ms | `--motion-duration-exit`, 150 ms | Capped by `--motion-exit-ratio` |
| `duration.standard` | 200 / 240 ms | `--motion-duration-moderate`, 200 ms | Also the collapse role |
| `duration.considered` | 360 / 480 ms | `--motion-duration-slow`, 300 ms, or `--motion-duration-slower`, 450 ms | No step in between was added |
| `--duration-spring` | 440 / 580 ms | `--motion-duration-spring-snappy`, `-smooth`, `-bouncy`: 324, 414, 501 ms | Computed for each spring |
| `ease.enter` | `(.16, 1, .3, 1)` | `--motion-ease-decelerate`, `(.05, .7, .1, 1)` | Same role, different curve |
| `ease.standard` | `(.22, 1, .36, 1)` | `--motion-ease-standard`, `(.2, 0, 0, 1)` | ArcUI's only slows down; ours also speeds up |
| `ease.exit` | `(.7, 0, .84, 0)` | `--motion-ease-accelerate`, `(.3, 0, 1, 1)` | ArcUI's is steeper |
| `ease.inOut` | `(.65, 0, .35, 1)` | `--motion-ease-in-out` | Equal |
| `spring.snappy` | 0.2 / 0.26 s, no bounce | `--motion-duration-spatial`, `--motion-ease-spatial` | Ours is 0.3 s with bounce 0.15 at level default |
| `spring.smooth` | 0.3 / 0.4 s, no bounce | `--motion-ease-spring-smooth` | 0.35 s, no bounce |
| `spring.morph` | 0.3 / 0.42 s, no bounce | `--motion-duration-morph`, `--motion-ease-morph` | New role. It never overshoots at any level |
| `spring.responsive`, `gentle` | Stiffness and damping | None | Not adopted |
| `stagger.item` | 35 ms | `--motion-stagger`, 30 ms, with `--motion-stagger-max` 300 ms | |
| `stagger.line`, `word`, `char` | 80, 40, 16 ms | None | `--motion-stagger` on one element covers it |
| `blur.subtle`, `soft` | 2, 4 px | `--motion-blur-sm`, `--motion-blur-md` | Equal |
| `blur.text` | 8 px | None | Not added |
| Press scale | 0.97 in most items | `--motion-scale-press`, 0.97 | Equal |
| Popup start scale | 0.97 | `--motion-scale-from`, 0.96 | |

Four tokens were added beside morph: `--motion-distance-xl` (32 px), `--motion-hold-duration` (800 ms), `--motion-loop-duration` (1.5 s) and `--motion-scale-pop` (0.8). Scripts read four more, `--motion-spring-{spatial,morph}-{response,damping}`, so a spring in TypeScript follows the same level as the CSS.

**Open question: the indicator.** ArcUI says a selected-state indicator must never overshoot. `motion-indicator` uses the spatial role, so ours passes its target by about 0.6% of the distance at level default and about 4.6% at expressive, computed from the damping of each spring. Moving it to the morph role would end that, and would also change how tabs move today.

## 3. Recurring patterns

Counts are folders out of 149 in ArcUI's source, from a text search. Three of the 149 are foundation folders, so read the counts as a rough rank.

### Enter and exit

Found in 123 folders, as `AnimatePresence`. ui-sdk already writes `data-starting-style` and `data-ending-style` on its popups, tabs panels, accordion panels and toasts, and keeps the element until the transition ends. `motion-presence` reads both, with `motion-fade`, `motion-zoom`, `motion-slide` or `motion-blur`.

Plain content gets the same two attributes from `t0Presence`, which calls `animateIn` and `animateOut` of `@ui-sdk/core`. Angular removes an `@if` block in the render that turns its condition false, so the block follows a second signal that turns off when `exited` fires. `presenceList` does this for a list. A leaving element is `inert`, and focus moves to a neighbor first.

### Swap in place

Found in 117 folders, as a blur inside a cross-fade. `motion-swap` puts all states in one grid cell. The inactive ones are `inert` or have `data-swap="out"`, and they fade, shrink slightly and blur. Both stay in the DOM, so neither needs an exit.

```html
<span class="motion-swap">
  <svg lucideCopy [attr.data-swap]="copied() ? 'out' : null"></svg>
  <svg lucideCheck [attr.data-swap]="copied() ? null : 'out'"></svg>
</span>
```

### Size that follows content

100 folders use a `ResizeObserver`. `t0AutoSize` goes on a wrapper with `motion-morph flow-root overflow-clip` and measures its one child. A panel that ui-sdk measures, such as an accordion, uses `motion-collapse`. Any other panel uses `motion-fold`, which moves a grid row from `0fr` to `1fr` and hides the closed content from the keyboard.

### Gliding highlight

Found in 21 folders, as a shared `layoutId`. Tabs and the segmented control have an indicator in ui-sdk, which writes its place into CSS variables that `motion-indicator` reads. For the other lists, `t0Highlight` measures the target after each render and writes `--motion-indicator-left`, `-top`, `-width` and `-height`. It has three modes: the item that is selected, hovered or focused. It does nothing until an indicator part is present, so a component can host it at no cost to those who do not use it.

### Press

`motion-press` scales the element on `:active`, quickly down and back on the spatial role. ui-sdk has no press attribute and none is needed, because the browser sets `:active` for Space on a button too.

### Numbers and text

90 folders use `tabular-nums`. `t0CountUp` counts to a value with `Intl.NumberFormat`. `motion-roll` moves one column of digits, which `animated-counter` builds on. `t0TextSplit` splits text with `Intl.Segmenter` into words or characters. It keeps whole any word of a script whose letters join, such as Arabic. In all of them a screen reader gets one plain copy of the final text, and the moving parts are `aria-hidden`.

### First view

Found in roughly 20 folders. `t0InView` uses one `IntersectionObserver` per margin. It hides content only when it starts fully below the screen, so nothing visible at load flashes. `motion-reveal` draws the fade and the rise, and `t0Stagger` numbers the items. A counter or a line starts on `entered()`, which turns true only when the element scrolls into view.

### Items that move to a new place

Found in 47 folders, as `layout`. `t0Flip` on the list and `t0FlipItem` on each row remember where a row was after the last render and glide it to the new place with the Web Animations API. A row that turns back keeps its speed. `injectViewTransition` covers a change of the whole page, such as the theme.

### Gestures

25 folders capture the pointer themselves and most repeat the same arithmetic. t0-ui uses ui-sdk's part where one exists: drawer, toast, slider, carousel, resizable, the scrub area of a number input, `createSwipeActions` and `createReorder`. For the rest, `@/lib/gesture` has `t0Drag`, `t0Hold` and `t0Scrub`, made with `definePrimitive` over `bindDrag` and `bindHold`, with ui-sdk's velocity tracker, projection and rubber band. A release goes to the snap point nearest to where the speed would carry the element.

Each gesture has keys, and the page adds a button for the same action. A hold never takes less than 400 ms, at any level.

### Shapes and lines

`motion-wipe` reveals an element from its start side with `clip-path`, for a check mark or a half star. `motion-draw` draws an SVG path that has `pathLength="1"`. Both replace ArcUI's animated `pathLength`.

### Feedback and loops

`motion-shake` marks a refused input and `motion-pop` a mark that was just set. `motion-pulse`, `motion-spin` and `motion-marquee` are loops, and `data-paused` pauses them. Under reduced motion only the spinner keeps turning.

## 4. The 146 items

Each item appears once, in the table of its main result. Where a second component also uses it, the row says so.

- **Patterns taken** says what the plan takes, and names the main parts it leaves out.
- **Builds on** names the ui-sdk primitive first, and then ours.
- **Effort** is the analysis's estimate for a full port, from S to XL. The word after it, routine or hard, is the plan's rating of our task, which is often smaller than a full port.

| Group | Items |
| --- | --- |
| Upgrades of existing components | 49 |
| New components | 47: 25 in wave 1, 17 in wave 2, 5 in wave 3 |
| Blocks | 26 |
| Skipped with a reason | 16 |
| No task in the plan | 8 |
| **Total** | **146** |

### Existing components that get an upgrade

| ArcUI item | Our counterpart | Patterns taken | Builds on | Effort |
| --- | --- | --- | --- | --- |
| `button` | `button` | Idle and pending labels cross-fade in one grid cell, so the width holds. No press scale on a popup trigger. Not taken: press depth by width, the width spring on a label change | ui-sdk `Button` pending state (`data-pending`); `motion-swap`, `motion-press` | M, hard |
| `action-button` | `button`, with `action-swap` for a success state | The pending swap above. Success is an `action-swap` demo (idle, saving, saved). Not taken: the directional arrow and the timed reset | ui-sdk `Button`; `motion-swap` | M, hard |
| `button-group` | `button-group`, new optional `ButtonGroupIndicator` | Highlight that glides to the hovered button, for ghost buttons. Not taken: fading dividers, collapse to icons | Plain layout directive in t0-ui; `t0Highlight` in hover mode with an item selector | L, routine |
| `dropdown-menu` | `dropdown-menu`, new optional `DropdownMenuHighlight` | Gliding highlight with the destructive tint, half exit travel, check mark that wipes in. Origin scale already existed | ui-sdk `Menu`, which moves real focus; `t0Highlight` in focus mode | M, hard |
| `context-menu` | `context-menu`, new optional `ContextMenuHighlight` | As `dropdown-menu`. Growth from the pointer is to be confirmed, not changed | ui-sdk `Menu` with a context trigger; `t0Highlight` | S, routine |
| `input` | `input` (no source change) | The error shake, delivered by `field`. Not taken: the word diff and the rolling count in the message row | ui-sdk `Input`; `motion-shake` through `field` | M, routine |
| `textarea` | `textarea`, new `autoSize` input | Height follows the text. Not taken: the contracting focus ring, because each style keeps its own ring | ui-sdk `Textarea`; `field-sizing: content`, with `t0AutoSize` shown as the fallback | S, routine |
| `search-field` | `input-group` demo `search-demo` | Composition only. The plan names no motion for the clear button | ui-sdk `Input` | S, routine |
| `form-field` | `field`, new `shake` input | The error fades and slides in by 4 px; the control shakes on a refused submit. Not taken: the reserved message row and the character counter | ui-sdk `Field`; `motion-presence`, `motion-shake` | M, routine |
| `select` | `select`, new optional `SelectHighlight` | Gliding highlight, check that wipes in, rotating chevron if the rule allows it. Not taken: the rolling trigger value | ui-sdk `Select` and its highlight output; `t0Highlight` in state mode | S, routine |
| `combobox` | `combobox`, new optional `ComboboxHighlight` | Gliding highlight, fading empty state. Not taken: list height that follows the filter | ui-sdk `Combobox` and its highlight output; `t0Highlight` | M, routine |
| `multi-select` | `combobox` chips demo | Chips enter and leave with a fade and a zoom. Not taken: the rolling "+N" overflow chip | ui-sdk `Combobox` with `multiple`; `presenceList` | M, routine |
| `command-palette` | `command`, new optional `CommandHighlight` | Gliding highlight; palette height follows the number of results in the dialog demo | ui-sdk `Command` and its highlight output; `t0Highlight`, `t0AutoSize` | M, routine |
| `checkbox` | `checkbox` | The check wipes in from the start side with a small pop. The library icon stays, so the mark still follows `iconLibrary`. Not taken: the morph from check to dash | ui-sdk `Checkbox` checked state; `motion-wipe`, `motion-pop` | S, routine |
| `radio-group` | `radio-group` | The dot scales in. Not taken: the shared row highlight | ui-sdk `Radio` and its indicator; `motion-presence` with `motion-zoom`, or an explicit transition | S, routine |
| `switch` | `switch` | The thumb travels on the spatial role and stretches while pressed, anchored to its side | ui-sdk `Switch`; an explicit `transition-[translate,width]` on motion tokens | S, routine |
| `toggle-group` | `toggle-group`, new optional `ToggleGroupIndicator` | One pressed fill that glides between options in single mode. Off in `multiple` mode, which has no single target. Not taken: joined fills | ui-sdk `ToggleGroup` and `Toggle`; `t0Highlight` in state mode | M, hard |
| `slider` | `slider` | The held thumb grows, the range follows key steps on the morph role, demo with a value bubble. Not taken: overdrag, digit readout, ticks | ui-sdk `Slider` (`data-dragging`) | L, routine |
| `calendar` | `calendar` | The new month enters from the side it lies on, or fades if ui-sdk gives no direction. Not taken: the gliding selection disc | ui-sdk `Calendar`; `motion-presence`, `motion-slide` | L, routine |
| `tabs` | `tabs` | Panels enter by direction; demo with a panel height that follows. The gliding indicator already existed. Not taken: edge fades of an overflowing list | ui-sdk `Tabs`, its indicator and `data-activation-direction`; `motion-slide`, `t0AutoSize` | M, routine |
| `scroll-area` | `scroll-area`, new `fade` input | Edges fade where content is hidden. Not taken: the thumb that thickens | ui-sdk `ScrollArea`; the existing `scroll-fade` utility | S, routine |
| `accordion` | `accordion` | The inner content fades with the height. Height motion already existed | ui-sdk `Accordion` and `--accordion-panel-height`; `motion-collapse` | S, routine |
| `resizable-panels` | `resizable` | The grip grows on hover and while dragged. Not taken: overdrag, content that dissolves, the restore tab | ui-sdk `Resizable` (`data-dragging`, `data-hovering`) | M, routine |
| `dialog` | `dialog` | Steps swap inside a height that follows (demo). A parent dialog scales back if ui-sdk marks it. Enter, exit and overlay blur already existed | ui-sdk `Dialog`; `t0AutoSize` | S, routine |
| `drawer` | `drawer` | The sheet spring takes its values from the motion level, so level none is instant. The gestures already existed in ui-sdk | ui-sdk `Drawer` and its `physics` input; `springOf` | S, hard |
| `bottom-sheet` | `drawer` with `snapPoints` | Nothing separate. Detents, velocity projection and rubber band are ui-sdk behaviour | ui-sdk `Drawer` | S, hard |
| `popover` | `popover` (confirm only) | Half exit travel, through the token. Scale from the anchor already existed | ui-sdk `Popover` and `--transform-origin`; `motion-zoom` | S, routine |
| `hover-card` | `hover-card` (confirm only) | As `popover`. Not taken: the softer fade when a second card opens at once, and the profile layout | ui-sdk `HoverCard` | M, routine |
| `tooltip` | `tooltip` (confirm only) | As `popover`; neighbouring tooltips are already instant. Not taken: the size and text morph of an open tooltip | ui-sdk `Tooltip` (`data-instant`) | M, routine |
| `toast` | `toast` | The success icon pops; loading to success cross-fades | ui-sdk `Toast` and its `--toast-*` variables; `motion-pop`, `motion-swap` | S, routine |
| `toast-stack` | `toast` | Confirm that enter, stack and swipe follow the motion tokens. Today the stack has a literal 500 ms transition. The stack and the swipe already existed | ui-sdk `Toast` stack and swipe variables | L, routine |
| `progress` | `progress` | The fill moves on the morph role, so it never passes its value. Not taken: the counted label | ui-sdk `Progress` | S, routine |
| `skeleton` | `skeleton`, new `shimmer` variant | A sweep that obeys the motion policy. The existing pulse does not, and needs the shadcn clone to change. Not taken: staggered pulse, reveal with height | Plain directive; a `motion-marquee` style sweep | S, routine |
| `pagination` | `pagination`, new optional `PaginationIndicator` | The mark glides to the current page. Not taken: numbers that slide when the window shifts | Links with `aria-current`; `t0Highlight` in state mode | M, routine |
| `avatar` | `avatar` | A photo fades in when it has loaded. Not taken: the status dot pop | ui-sdk `Avatar` loading status | S, routine |
| `avatar-group` | `avatar` demo | The group spreads on hover. Not taken: the slot that opens for a new member | ui-sdk `Avatar`; spatial role | M, routine |
| `badge` | `badge` demo `count-demo` | A count that rolls and pops on change. Not taken: the width spring | Plain directive; `animated-counter`, `motion-pop` | S, routine |
| `kbd` | `kbd`, new `pressed` input | The cap moves down by 1 px and loses its shadow while pressed | Plain directive; effects role | M, routine |
| `card` | `card` demo `hover-demo` | The card lifts on hover. Not taken: the morph from card to quick look | Plain directive; effects role | L, routine |
| `metric-card` | `card` demo `metric-demo` | Value rolls and trend line draws on first view | `animated-counter`, `sparkline`, `t0InView` | M, routine |
| `empty-state` | `empty` demo | Media, title and actions reveal one after another | Plain directive; `motion-reveal`, `t0InView` | M, routine |
| `empty-states` | `empty` demo, shared with `empty-state` | The staggered reveal only. Not taken: the vector morph of the illustration and the pointer parallax, which belong to ArcUI's art | As `empty-state` | M, routine |
| `line-chart` | `chart` | The enter starts on first view and its time follows the motion level. Not taken: spring crosshair, range morph | unovis; `t0InView`, `motionOf` | L, routine |
| `bar-chart` | `chart` | As `line-chart`. Not taken: the zoom that pins the latest bar | unovis; `t0InView`, `motionOf` | L, routine |
| `donut-chart` | `chart` | As `line-chart`. The plan does not name this item. Not taken: active segment lift, rolling centre readout | unovis; `t0InView`, `motionOf` | L, routine |
| `sortable-data-table` | `table` demo `reorder-demo`, and block `data-table-01` | Rows glide on a sort and leave with a fade; the sort icon rotates. Not taken: the sorted column band | Plain table directives; `t0Flip`, `presenceList` | M, routine |
| `code-block` | `code-block` | Copy and check icons cross-fade. Not taken: collapse and expand of long code | ui-sdk `Button`; `motion-swap` | M, routine |
| `carousel` | `carousel` | The time follows the motion level if ui-sdk offers an input. A later reading found none, so this stays a known gap. Not taken: neighbour depth, pill drain | ui-sdk `Carousel` | M, routine |
| `otp-input` | `input-otp` | A filled slot pops, the group shakes on an error, the caret blink follows the motion level. Not taken: the gliding focus ring | ui-sdk `OTPInput`; `motion-pop`, `motion-shake` | M, routine |

The plan calls the toast task `sonner`, after shadcn. The folder in this repo is `toast`.

Twelve more components get an upgrade and have no row here, because the plan's source for them is in another table or is not an ArcUI item: `menubar`, `alert-dialog`, `sheet`, `collapsible`, `navigation-menu`, `sidebar`, `spinner`, `message`, `trace`, `questionnaire`, `attachment` and `item`.

### New components, wave 1

| ArcUI item | New name | Patterns taken | Builds on | Effort |
| --- | --- | --- | --- | --- |
| `segmented-control` | `segmented-control` (pilot) | The selection pill glides; labels change color only. Not taken: edge fades of a track that scrolls | ui-sdk `SegmentedControl` and its own indicator; `motion-indicator` | M, hard |
| `action-swap` | `action-swap` (pilot) | States cross-fade in one cell; the width follows on the morph role. Not taken: letter morph, fold to a spinner, built-in async states | Directives only; `motion-swap`, `motion-morph` | L, hard |
| `icon-morph` | `icon-morph` | Six pairs of line icons morph between two states. Not taken: bell ring, heart burst | Own SVG; `motion-morph` | L, routine |
| `animated-counter` | `animated-counter` | Digit columns roll, separators fade, width follows. Starts on first view | Component; `motion-roll`, `t0InView`, `Intl.NumberFormat` | M, routine |
| `hold-to-confirm` | `hold-to-confirm` | Progress fill while held, rewind on early release. A short press shows Confirm and Cancel instead | `t0Hold`, over ui-sdk `bindHold` | M, hard |
| `swipe-actions` | `swipe-actions` | Row follows the finger, actions at both sides, full swipe. Not taken: glyph reveal by distance | ui-sdk core `createSwipeActions` in `definePrimitive` | L, hard |
| `theme-switch` | `theme-switch` | Circular reveal from the button; sun and moon cross-rotate. The app owns the stored mode | ui-sdk `Toggle`; `injectViewTransition`, `motion-swap` | M, routine |
| `inline-edit` | `inline-edit` | Text and input swap in one cell. Not taken: width that follows typing, optimistic save, failure flash | `definePrimitive` with idle and editing states; `motion-swap` | L, routine |
| `number-field` | `number-field`, parts `NumberInput*` | Press feedback on the step buttons. The value does not roll, because a text field has to show what is typed. Not taken: strain at a limit | ui-sdk `NumberInput` | L, routine |
| `scrub-input` | `number-field`, parts `NumberInputScrubArea` and cursor | Drag a label to change the number, with a stand-in cursor. Not taken: rubber band and track fill | ui-sdk `NumberInputScrubArea` | M, routine |
| `tag-input` | `tag-input`, parts `TokenInput*` | Tags enter and leave with a fade and a zoom. Not taken: gliding focus ring, duplicate pulse | ui-sdk `TokenInput`; `motion-presence` | M, routine |
| `chip-group` | `chip-group` | The check swaps in and the chip widens for it. Not taken: "+N more" folding, neighbours that glide | ui-sdk `ToggleGroup` and `Toggle`; `motion-swap`, `motion-morph` | L, routine |
| `rating` | `rating` | Stars fill by a wipe, with halves, and pop on select, one after another. Not taken: the rolling value word | ui-sdk `Rating`; `motion-wipe`, `motion-pop` | M, routine |
| `file-dropzone` | `file-dropzone`, parts `FileInput*` | The zone reacts to a drag, files enter and leave. Not taken: pointer glow, fitted dashes, shake on a refused drop | ui-sdk `FileInput`; `presenceList` | L, routine |
| `password-field` | `password-field`, parts `PasswordInput*` | Eye and eye-off cross-fade. Not taken: the value resolve | ui-sdk `PasswordInput`; `motion-swap` | M, routine |
| `password-strength` | `password-field` demo with `usage-meter` | A strength meter that moves on the morph role. Not taken: the rule checklist with ticks and the estimator functions | ui-sdk `PasswordInput` and `Meter` | L, routine |
| `expandable-text` | `expandable-text` | Clamped text opens to its height with a fade at the cut. The trigger hides when the text fits | ui-sdk `Collapsible`; `motion-collapse` | M, routine |
| `announcement-bar` | `announcement-bar` | Messages swap, the bar folds when closed, rotation always has a pause control. Not taken: ring timer, countdown digits | `definePrimitive`, ui-sdk `Toggle` for pause; `motion-swap`, `motion-fold` | L, routine |
| `sparkline` | `sparkline` | The line draws on first view. Not taken: scrub cursor, data morph | Own SVG; `motion-draw`, `t0InView` | M, routine |
| `usage-meter` | `usage-meter`, parts `Meter*` | The bar moves on the morph role and changes color at a threshold. Not taken: segments, overage hatch, legend | ui-sdk `Meter` | L, routine |
| `gauge` | `gauge` | The arc sweeps on first view and follows the value | ui-sdk `Meter`; own SVG with `stroke-dashoffset`, `t0InView` | M, routine |
| `timeline` | `timeline` | Items reveal in order and the connector of a finished item draws. Not taken: rows that expand, rolling day count | ui-sdk `Timeline`; `t0Stagger`, `motion-reveal` | L, routine |
| `image-compare` | `image-compare` | The divider follows the pointer and glides after a press or a key. Not taken: overdrag, handle morph, orientation turn | ui-sdk `Slider`; `clip-path` from the value | M, hard |
| `text-reveal` | `text-reveal` | Words or characters reveal in order: fade, rise or blur | `t0TextSplit`, `t0InView`, `motion-reveal` | S, routine |
| `in-view-title` | `text-reveal` | Folded in, because `text-reveal` already starts on view. Not taken: the line, tracking and wipe variants | As `text-reveal` | M, routine |

Wave 1 also has `toolbar`, a thin wrapper of ui-sdk's `Toolbar` that `floating-button-group` needs, and `marquee`, which the block `logo-cloud-01` needs.

### New components, wave 2

| ArcUI item | New name | Patterns taken | Builds on | Effort |
| --- | --- | --- | --- | --- |
| `copy-button` | `copy-button` | Copy and check swap, with an announcement. Not taken: the word swap in reserved widths | ui-sdk `Button`; `action-swap` | S, routine |
| `tree-view` | `tree-view`, parts `Tree*` | Branches open by height, the chevron rotates, optional gliding highlight. Not taken: folder icon swap, drawn guide lines | ui-sdk `Tree` and `--tree-group-height`; `motion-collapse`, `t0Highlight` | L, hard |
| `confirm-morph` | `confirm-morph` | The button widens into a question and its answers. It returns to rest after a timeout. Not taken: countdown ring, undo | `definePrimitive` with idle and confirming; `t0AutoSize`, `action-swap` | L, routine |
| `floating-button-group` | `floating-button-group`, and `toolbar` in wave 1 | The bar rises in when something is selected. Not taken: the gliding highlight between its buttons | ui-sdk `Toolbar`; `motion-presence`, `motion-slide` | L, routine |
| `reactions` | `reactions` | The emoji pops and the count rolls. Not taken: the picker | ui-sdk `ToggleGroup` with `multiple`; `motion-pop`, `animated-counter` | L, routine |
| `expanding-search` | `expanding-search` | An icon button widens into a field. Not taken: the results panel, which `command` covers | `definePrimitive` with open and close; `motion-morph` | L, routine |
| `shortcut-recorder` | `shortcut-recorder` | Keys press in while held. Not taken: conflict messages and the shortcut list | `definePrimitive`; `kbd` with `pressed` | L, routine |
| `ruler-slider` | `ruler-slider` | A ruler scrolls under a fixed mark. Native scrolling and snapping replace ArcUI's own inertia | ui-sdk `Slider` for value and keys; CSS `scroll-snap` | L, hard |
| `date-picker` | `date-picker` | Popover, calendar and presets in one component; the month enters by direction. Not taken: rolling label segments | ui-sdk `DatePicker` | M, hard |
| `date-range-picker` | `date-picker` in range mode | ui-sdk has the range mode, with two inputs. The plan names no range demo, so one should be added. Not taken: the surface morph and the stretching range bar | ui-sdk `DatePicker` in range mode | L, hard |
| `color-picker` | `color-picker` | Thumbs grow while dragged, swatches press. Not taken: format morph, contrast readout | ui-sdk `ColorPicker` | L, hard |
| `stepper` | `stepper` | The separator fills, number and check swap, content enters by direction | ui-sdk `Tabs` if the semantics fit; `motion-swap`, `t0AutoSize` | L, hard |
| `countdown` | `countdown` | Each segment rolls. Not taken: the pulse at the end | `animated-counter` | M, routine |
| `activity-heatmap` | `activity-heatmap` | Cells reveal by column. Not taken: the gliding ring and tooltip | `definePrimitive` grid with roving focus; `t0InView` | L, routine |
| `reorderable-list` | `reorderable-list` | The row lifts and follows the pointer, the others glide. Not taken: rolling position digits | ui-sdk core `createReorder` and `createAutoScroll`; `t0Flip` | M, hard |
| `card-stack` | `card-stack` | Throw by speed, slight rotation, the next cards rise. Not taken: stamps, undo, deal back | `t0Drag`, `springOf`; buttons for the same moves | L, hard |
| `text-morph` | `text-morph` | Letters both words share move; the rest fade | `@/lib/text`, `t0AutoSize` | M, routine |

### New components, wave 3

| ArcUI item | New name | Patterns taken | Builds on | Effort |
| --- | --- | --- | --- | --- |
| `json-viewer` | `json-viewer` | Opens and closes as `tree-view` does. Not taken: search with a gliding scroll | ui-sdk `Tree` through `tree-view`; `copy-button` | L, routine |
| `mention-input` | `mention-input`, parts `TriggerMenu*` | Menu at the caret, optional gliding highlight. Not taken: height that follows the rows | ui-sdk `TriggerMenu`; `t0Highlight` | L, hard |
| `signature-pad` | `signature-pad` | Stroke width by speed. Not taken: replay and the wipe on clear | Pointer capture and `createVelocityTracker`; canvas | L, hard |
| `treemap` | `treemap` | Tiles glide to new places and reveal on view. Not taken: zoom that keeps text undistorted on each frame | Own layout; `t0Flip`, `t0InView` | L, hard |
| `tree-table` | `tree-table` | Child rows fade in and out, the chevron rotates. Row height does not animate | `definePrimitive` treegrid; `presenceList` | XL, hard |

### Blocks

| ArcUI item | Block | Patterns taken | Builds on | Effort |
| --- | --- | --- | --- | --- |
| `user-menu` | `user-menu-01` | Menu with the gliding highlight and a theme switch. Not taken: the phone sheet and the presence dot morph | `dropdown-menu`, `avatar`, `theme-switch` | L, routine |
| `cookie-consent` | `cookie-consent-01` | The card rises in. Decline is as visible as accept. Not taken: one surface that morphs between bar, panel and chip | `card`, `switch`, `collapsible`; `motion-presence` | L, routine |
| `billing-toggle` | `pricing-01` | The thumb glides between monthly and yearly and the prices roll | `segmented-control`, `animated-counter` | L, routine |
| `plan-comparison` | `pricing-01`, and `comparison-01` for the table | Prices roll on a billing change. The plan does not name this item. Not taken: the differences filter and the rail under the chosen plan | `segmented-control`, `animated-counter`, `card` | M, routine |
| `comparison-table` | `comparison-01` | Sticky header. The plan names no motion. Not taken: rows that fold when equal, drawn check marks | `table`, `tooltip`, `badge` | M, routine |
| `onboarding-checklist` | `onboarding-01`, a different form | A three-step flow with directional content and a height that follows. Not taken: the checklist itself, with its progress ring, strike and fold | `stepper`, `chip-group` | L, hard |
| `brush-chart` | `chart-brush-01` | A window selects the range by pointer or arrow keys. Not taken: the average band when zoomed out | unovis, two slider thumbs for semantics | L, hard |
| `waffle-chart` | `chart-waffle-01` | Cells reveal in order. Not taken: cells that glide on new data | CSS grid; `t0InView` | M, routine |
| `slope-chart` | `chart-slope-01` | Lines draw on view. Not taken: spring morph between data sets | Own SVG; `motion-draw` | M, routine |
| `filter-toolbar` | `filters-01` | Chips, and a bar that rises in while filters are active. Not taken: the trigger that becomes its menu | `chip-group`, `popover`, `floating-button-group`, `expanding-search` | L, routine |
| `comment-thread` | `comments-01` | Reactions pop and roll, long comments open. Not taken: edit in place and the mention list | `reactions`, `expandable-text` | XL, routine |
| `chat-thread` | `chat-01` | Messages rise in, typing dots pulse. Not taken: read receipts that travel | `message`, `bubble`, `message-scroller`, `mention-input`; `motion-pulse` | XL, hard |
| `notification-center` | `notifications-01` | Swipe to archive or delete, rows leave, empty state. Not taken: the panel that grows from the bell | `item`, `swipe-actions`, `tabs`; `presenceList` | L, hard |
| `file-upload` | `file-upload-01`, and a demo of `attachment` | File rows enter and leave; progress runs on the morph role | `file-dropzone` (ui-sdk `FileInput`), `progress` | L, routine |
| `changelog-feed` | `changelog-01` | Releases reveal on view. Not taken: the month navigation that rolls, the subscribe pill | `timeline` | XL, routine |
| `page-header` | `page-header-01` | Tabs with the gliding indicator. Not taken: condensing on scroll, actions that fold | `breadcrumb`, `tabs` | L, routine |
| `logo-marquee` | `logo-cloud-01`, with the new component `marquee` (wave 1) | An endless strip with a pause control, still under reduced motion | `marquee`: `motion-marquee`, ui-sdk `Toggle` for pause | S, routine |
| `site-header` | `header-01` | Paired slide of the menu panels, which already existed. Not taken: hover highlight, header that turns solid on scroll | ui-sdk `NavigationMenu`; `sheet`, `theme-switch` | L, routine |
| `site-footer` | `footer-01` | None named. Not taken: the logo rise and the message swap | `input-group`, `separator` | M, routine |
| `hero-section` | `hero-01` | Headline and actions reveal in order, with nothing hidden at first paint. Not taken: the WebGL mesh and the tilted screenshot | `text-reveal`, `announcement-bar`; `t0Stagger` | L, routine |
| `faq-section` | `faq-01` | The accordion fade. Not taken: category rail and search | ui-sdk `Accordion` | M, routine |
| `contact-section` | `contact-01` | Pending, then sent, in the button; the field shakes on an error. Not taken: the panel that morphs from form to thanks | `field`, `button`, `action-swap` | L, routine |
| `blog-grid` | `blog-01` | Posts reveal in order and cards lift. Not taken: image morph from card to reader | `card`; `t0Stagger` | L, routine |
| `stats-band` | `stats-01` | Values roll and lines draw on first view. A block visible at load shows its final values | `card`, `animated-counter`, `sparkline` | M, routine |
| `cta-section` | `cta-01` | Reveal on view. Not taken: the setup illustration | `card`, `button`; `motion-reveal` | M, routine |
| `newsletter-signup` | `newsletter-01` | The success message swaps in and is announced. Not taken: the stack of issues and the reader count | `input-group`, `action-swap` | L, routine |

`data-table-01` is the 26th new block. Its ArcUI item, `sortable-data-table`, is in the first table.

### Skipped

| ArcUI item | What covers it | Reason | Builds on | Effort |
| --- | --- | --- | --- | --- |
| `expanding-button-group` | None. See `button-group` and `expanding-search` | A second group that expands would repeat the button-group indicator and `expanding-search` | Analysis suggested ui-sdk `Toolbar` | L |
| `theme-switch-eclipse` | `theme-switch` has one variant | One circular reveal is the pattern. Each variant is decoration on the same view transition and needs its own policy cases | `injectViewTransition` | S |
| `theme-switch-split` | `theme-switch` has one variant | As `theme-switch-eclipse` | `injectViewTransition` | S |
| `theme-switch-rise` | `theme-switch` has one variant | As `theme-switch-eclipse` | `injectViewTransition` | S |
| `phone-input` | Demo `phone-demo` of `input-group` | As a component it needs a country and format data set that the registry would have to keep up to date | ui-sdk `Input` and `Select` | L |
| `morph-select` | `select` gets the highlight instead | A trigger that turns into the list works against ui-sdk's popup position and focus | ui-sdk `Select` | XL |
| `elastic-slider` | `slider` gets the thumb feedback | Stretch past the ends adds nothing to a form control | ui-sdk `Slider` | L |
| `rich-text-editor` | None | Needs an editor engine, which is a large dependency and a product of its own | None | XL |
| `streamgraph` | None | A rare chart form that needs its own layout code | None | L |
| `ridgeline` | None | As `streamgraph` | None | L |
| `text-shimmer` | The existing `shimmer` utility, used by `trace` | The effect already exists. The analysis asked for two additions that the plan leaves out: settle to solid at the end, and pause off screen | `shimmer` in `motion.css` | S |
| `wave-text` | None | A decorative loop with no function, which would also need a pause control under WCAG 2.2.2 | None | M |
| `slot-text` | Demo `slot-demo` of `animated-counter` | Delivered as a demo and not as a component | `motion-roll` | M |
| `signup-form` | `signup-01` to `signup-05` | The blocks exist. They get the field shake and the pending swap. Not taken: steps that slide | `field`, `button` | L |
| `sign-in` | `login-01` to `login-05` | As `signup-form`. Not taken: the avatar that travels between steps | `field`, `button` | L |
| `login-centered` | `login-01` to `login-05` | As `signup-form` | `field`, `button` | M |

The plan also rules out five approaches: a port of the Motion library, a press directive in TypeScript, CSS anchor positioning for the highlight, a rerun of the style patches without shadcn's source, and inline SVG marks in place of the library icons.

### No task in the plan

The analysis recommended folding these eight into an existing component. The plan has no task for them and gives no reason, so they look like omissions. Each needs a yes or a no before the wave it would join.

| ArcUI item | Our counterpart | Pattern the analysis recommends | Would build on | Effort |
| --- | --- | --- | --- | --- |
| `split-button` | `button-group`, which has `split-demo` | Press that scales the group, chevron that rotates on open | ui-sdk `Menu`; `motion-press` | S |
| `breadcrumb` | `breadcrumb` | A crumb that slides in when the path changes, reserved width, underline fade | Plain directives; `t0Presence` | S |
| `alert` | `alert` | A dismissible alert that folds away, text that swaps, icon pop | Plain directive; `motion-fold`, `motion-swap` | M |
| `money-input` | `number-field` with a currency format | Currency demo. ui-sdk's `format` covers the text; the digit rolls do not fit a text field | ui-sdk `NumberInput` | M |
| `time-picker` | `select` or `combobox` | A demo of time slots that opens centred on the chosen time | ui-sdk `Select` | S |
| `expandable-card` | `card` with `collapsible` | A demo: content fades first, then the card closes | ui-sdk `Collapsible`; `motion-collapse` | M |
| `radio-cards` | `radio-group`, which has `choice-card-demo` | One ring that glides to the chosen card | ui-sdk `Radio`; `t0Highlight` in state mode | M |
| `range-histogram-slider` | `slider` | A histogram part whose lit bars are clipped between the thumbs. The analysis rates it high for price filters | ui-sdk `Slider`; `clip-path` | M |

## 5. Gaps to raise with ui-sdk

Checked against `@ui-sdk/angular` and `@ui-sdk/core` 0.1.0-beta.25. vercel-labs/ui takes no pull requests from forks, so each is an issue, with a comment that links a branch of the fork. The owner sends them. The first one matters most, because users see it and t0-ui cannot fix all of it.

| Gap | Effect | What t0-ui does now |
| --- | --- | --- |
| Motion that ui-sdk runs in a script reads only the system's reduced motion setting. Affected: carousel slides, drawer snap, scroll picker, scroll area going to its end | These still move at level none, and when only the app asks for reduced motion | The drawer upgrade passes `physics`. The others stay in `KNOWN_GAPS` of `verification/motion/policy.test.ts` |
| No indicator position for toggle group, menu, menubar and toolbar | No gliding highlight from ui-sdk | `t0Highlight` measures |
| No attribute for press or hover | Only CSS can react | `:active`, and `:hover` behind a media query |
| No in-view behavior | No motion on first view | `t0InView` |
| No layout move outside the `step` hook of `createReorder` | No glide after a sort | `t0Flip` |
| A scripted exit is waited for only when it starts in the task that closes the popup | A later animation is cut off | Start it in `(beforeOpenChange)` |
| The slider gives no value for a drag past its ends | No stretch from ui-sdk | Not needed, because the stretch is skipped |
| Angular has no public popup builder; `popup.d.ts` is not exported | A popup of our own cannot use ui-sdk's positioning directly | Compose `Popover` or `Dialog` |
| No hook around a change of color scheme | A view transition has to wrap the call | `injectViewTransition` in `theme-switch` |
| The types of `solveSpring` do not say whether a damping ratio above 1 works | A spring with negative bounce is undefined | No token has a negative bounce |
| A hover card has no `data-instant`, which a tooltip has | A second card that opens at once cannot be told apart in CSS | Nothing. The plan leaves hover card as it is |

## 6. Risks, and what could not be verified

### Checked so far

The last recorded run in this worktree, on 13 December, passed type checking, the verify run for the lib files, `pnpm verify` for `button` and `tabs`, and `pnpm test:packages` with 2,022 tests passed, 2 expected failures and 9 skipped. That covers the motion layer in Chromium. These results come from its log and were not run again for this document.

### Risks

- **Stylesheet size.** `content.css` was 391,073 bytes before this work, against a limit of 400,000. The limit is now 520,000 in the worktree. The plan is to measure after each wave, and to stop and split the sheet above 480,000. The size with the new components is unknown.
- **No copy of shadcn's source on this machine.** New `cn-*` names get their rules without it, but a token in an existing rule cannot change. That holds back the skeleton's pulse, possibly the spinner, the navigation menu viewport and the sidebar width. Cloning it is a download that needs the owner's permission.
- **The upgrade list is an upper bound.** Where a style rule already holds a transition, an upgrade may shrink to a demo. `verification/motion/census.json` shows where.
- **The menu highlight may not hold in every style.** It relies on a stronger selector to clear the item's own background. If a style defeats it, the part ships only in the styles where it works. In `menubar` it may be put off, because tests pin seven of its parts.
- **Part names may be rejected.** `gauge` over `Meter`, `stepper` over `Tabs` and `image-compare` over `Slider` may fail the naming rule. Then the part takes the primitive's name or defines its own primitive.
- **Time.** 45 components and 26 blocks make `pnpm verify` and `pnpm test` longer, and whole-project test runs wait for one lock.
- **Icon names.** The names in the four other icon libraries are chosen by hand. A wrong name that exists passes each test and draws the wrong icon.
- **Credit.** Behavior is rewritten and not copied, but some components follow ArcUI's design closely. The plan recommends a credit in the registry's license notes. The owner decides the wording.
- **`AGENTS.md`.** It still states the old stylesheet limit. The change is ready as a diff and has not been applied.

### Not verified

- **ArcUI's current motion values.** Its site and its repository disagree, as section 2 says.
- **`form-field`, `kbd` and `wave-text` in the repository.** They are in the site's registry and its free list, and not in the repository at commit `8302b52`. Their MIT license rests on the statement on the site, not on the repository's license file.
- **WebKit and Firefox.** Chromium supports each feature that has a CSS fallback, so the fallbacks run only where another engine does. The tests skip an engine that Playwright has not installed, and installing one is a download.
- **Server rendering and hydration.** The docs app has neither. The directives are tested with a server platform id only, so "no flash after hydration" is unproven.
- **Touch.** Drag physics is tested in Chromium with a mouse. How a gesture feels on a phone needs a check by hand.
- **Installing from the registry.** `pnpm registry:check` needs the network and is part of the release gate.
- **Everything in section 4.** The rows come from the analysis and the plan. None of those components or blocks has been built, so a row can change once its task starts.

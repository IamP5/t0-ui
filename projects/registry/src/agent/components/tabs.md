Put `t0Tabs` on an element, not on `<ng-container>`: it lays out the list and the panels. Give `t0TabsList` an `aria-label`. An agent finds the tabs by that name and selects a tab with `setValue` and the tab's text.

Each `t0TabsTab` and its `t0TabsPanel` take the same `value`. The first enabled tab starts selected unless you set `defaultValue` or bind `[(value)]`. A `disabled` tab stays focusable and cannot be selected. Arrow keys select a tab as they focus it. Set `activation="manual"` on `t0Tabs` to wait for Enter or Space.

`variant` on `t0TabsList` is `default`, a muted bar with a raised pill, or `line`, a line under the selected tab. The list draws the pill or the line itself, as one indicator that slides from tab to tab, so add no indicator and no background to the selected tab. `orientation="vertical"` on `t0Tabs` puts the list beside the panels, and the up and down arrows move the selection.

Name a tab with its text. Put an icon before the text with `data-icon="inline-start"` on the `<svg>`, or after it with `data-icon="inline-end"`, and the tab trims its padding on that side. Give an icon-only tab an `aria-label`: an agent and a screen reader both name the tab by it. Leave `aria-label` off a tab with text, because a screen reader would say the label while an agent reads the text.

The new panel fades in and slides from the side of its tab, and the old one is hidden at once. Add no animation and no `transition-*` class to `t0TabsPanel`. Where the panels have different heights, put them in one element inside `<div t0AutoSize class="motion-morph flow-root overflow-y-clip [--motion-duration:var(--motion-duration-moderate)] [--motion-ease:var(--motion-ease-standard)]">`, from the `auto-size` item.

---
title: RTL
description: Right-to-left support for t0-ui components.
---

t0-ui components follow the direction of the page for languages like Arabic, Hebrew, and Persian. Keyboard navigation and popup placement come from ui-sdk and always follow it. The styles follow it where a part uses logical classes, and several parts still use physical ones, listed under [Known Issues](#known-issues).

::preview name="card-rtl" direction="rtl" previewClass="h-auto" caption="A card component in RTL mode." hideCode

## Get Started

Select your framework to get started with RTL support.

:::linked-cards
::linked-card href="/docs/rtl/angular" title="Angular" icon="angular"
:::

## How it works

Set `dir="rtl"` on `<html>` or on any element around the components. There is no provider and no setting in `components.json`.

- ui-sdk reads the direction from the page, and left and right arrow keys move the way the text reads.
- A popup with `side="start"` or `side="end"` opens on the side the text starts or ends on.
- Classes such as `ms-*`, `pe-*`, `start-*` and `text-start` follow the direction. Classes such as `ml-*`, `pr-*`, `left-*` and `text-left` do not.
- Parts that point somewhere flip their icons with `rtl:` classes: the breadcrumb separator, the pagination arrows and the switch thumb.

The shadcn CLI can rewrite physical classes into logical ones when `components.json` sets `rtl: true`. t0-ui has not tested that rewrite on its items and does not rely on it.

## Try it out

The component pages draw their parts in Arabic and Hebrew in an RTL section. Pick the language above the preview:

- [Accordion](/docs/components/accordion#rtl)
- [Alert](/docs/components/alert#rtl)
- [Badge](/docs/components/badge#rtl)
- [Button](/docs/components/button#rtl)
- [Card](/docs/components/card#rtl)
- [Checkbox](/docs/components/checkbox#rtl)
- [Collapsible](/docs/components/collapsible#rtl)
- [Input](/docs/components/input#rtl)
- [Label](/docs/components/label#rtl)

## Known Issues

These parts set a physical class where a logical one would follow the direction. Under `dir="rtl"` the class keeps its side.

| Part | Physical classes | What it does in RTL |
| --- | --- | --- |
| Accordion | `text-left`, `ml-auto` | The trigger text aligns left, and the chevron keeps its auto margin on its left. |
| Alert, Item, Field, Table | `text-left` | The text stays aligned left. |
| Alert | `pr-18`, `right-2` | The action stays on the right, with the space for it. |
| Select, Dropdown Menu, Context Menu, Menubar, Combobox | `pl-*`, `pr-8`, `right-2`, `ml-auto` | The check mark stays on the right, the checkable items keep their padding for it on the right, and the shortcut keeps its auto margin on its left. |
| Native Select | `pl-2.5`, `pr-8`, `right-2.5` | The chevron stays on the right. |
| Button Group, Toggle Group, Input OTP | `rounded-l-*`, `rounded-r-*`, `border-l-0` | The outer corners round on the wrong ends. |
| Input Group | `pl-*`, `pr-*`, `ml-*`, `mr-*` | The addons keep their left and right spacing. |
| Carousel | `-left-12`, `-right-12`, `-ml-4`, `pl-4` | The previous and next buttons stay on their sides. |
| Sidebar | `left-*`, `right-*`, `text-left` | Parts of the layout stay on their sides. |
| Dialog, Sheet | `right-2`, `right-3` | The close button stays on the right. |
| Progress | `ml-auto` | The value label keeps its auto margin on its left. |
| Navigation Menu | `motion-slide-from-left`, `motion-slide-from-right`, `ml-1` | The content slides in from a fixed side. |

The submenu chevrons of the menus have no `rtl:` class, so they point right in RTL.

Until a part is fixed, override the class where you use it. Every part merges your `class` over its own, so `class="text-start"` on a part replaces its `text-left`.

## Font Recommendations

For the best RTL experience, we recommend using fonts that have proper support for your target language. [Noto](https://fonts.google.com/noto) is a great font family for this and it pairs well with Inter and Geist.

See the [Angular guide](/docs/rtl/angular) for installing and configuring an RTL font.

## Animations

The motion utilities have logical forms, `motion-slide-from-start` and `motion-slide-from-end`, which slide in from the side the text starts or ends on.

Popups use the top layer of the browser but stay where you write them in the DOM, so they take the direction of the elements around them. You do not need to pass `dir` to popup content.

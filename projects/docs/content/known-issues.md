---
title: Known Issues
description: What the t0-ui beta does not do yet, or does differently from shadcn/ui, one line each.
---

t0-ui is in beta. This page lists what we already know about, so you can skip reporting it. Each line says what you see and where.

## Before you start

- The components depend on ui-sdk (`@ui-sdk/angular` and `@ui-sdk/core`), which is itself a beta. The registry pins it to version 0.1.0-beta.24.
- That version of ui-sdk needs Angular 21 or 22.

## Send feedback

Open an issue on [the t0-ui repository on GitHub](https://github.com/IamP5/t0-ui/issues). Say which page or component, what you did, what you saw, and your Angular version.

## Components

### Calendar

- Only the Gregorian calendar is supported.
- There are no week numbers.
- Month names are long, such as "December".
- The month and year dropdowns draw a border.
- The Next button stays enabled past the last month.
- The cells of the hero calendar are 32 px, where shadcn/ui's are 28 px.

### Carousel

- A disabled Previous or Next button still takes keyboard focus.

### Chart

- On a phone-width screen, the last x-axis label of the lead demo is clipped by about 2 px.
- The Legend and RTL charts are 28 px shorter than shadcn/ui's.

### Code Block

- There is no Markdown demo.

### Command

- The search field shows a focus ring when the dialog opens.

### Context Menu

- Submenus open 8 px higher than shadcn/ui's.
- The Sides demo flips differently on a phone-width screen.

### Drawer

- A non-modal drawer does not close on Escape after you click outside it.
- A nested drawer on another side than its parent takes the parent's handle layout.
- The nested demo has one "Close" button for each level.

### Hover Card, Popover

- On a phone-width screen, a card set to open left, right, start or end can leave the window.

### Input OTP

- The gaps around the separator are 8 px.

### Marker, Message

- The lead demos have no shimmer animation.

### Menubar

- Menus sit 4 px off shadcn/ui's position, because they keep ui-sdk's default offsets.

### Message Scroller

- The list can jump after Load History.

### Questionnaire

- The Custom Validation demo validates by hand, not with zod.

### Sheet, Dialog

- When one opens over a filled text field, the field's text is selected.

### Toast

- The `side` and `align` inputs do not move the toast region.
- At most 3 toasts show, where shadcn/ui shows 5.

## Across the library

### Forms

- No part implements `ControlValueAccessor`.

### Icons

- A few glyphs are Lucide where shadcn/ui uses Tabler, in Empty and Input Group.

### Right to Left

- Keyboard shortcuts read "⌘T" where shadcn/ui shows "T+⌘".
- Arabic headings look heavier than shadcn/ui's.
- An Arabic tooltip is 16 px wider.

### Themed Previews

- A themed preview frame shows the default colors for a moment, until its small stylesheet arrives.

### This Site

- The pickers of [Create](/create) are not ported.
- [Create](/create) keeps an "Open in v0" button. It opens v0.dev with the theme's address, and t0-ui has no tie to that product.
- Typography has no shadcn/ui page to compare with.

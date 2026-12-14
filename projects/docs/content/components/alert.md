---
title: Alert
description: Displays a callout for user attention.
---

::preview name="alert" previewClass="h-auto sm:h-72 p-6"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/alert
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install class-variance-authority clsx tailwind-merge
```

::step Copy and paste the following code into your project.

::source name="alert" title="components/ui/alert/alert.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import { Alert, AlertAction, AlertDescription, AlertTitle } from '@/components/ui/alert/alert';
```

```angular-html
<div t0Alert>
  <svg lucideInfo />
  <div t0AlertTitle>Heads up!</div>
  <div t0AlertDescription>You can add components and dependencies to your app using the cli.</div>
  <div t0AlertAction>
    <button t0Button variant="outline">Enable</button>
  </div>
</div>
```

## Composition

Use the following composition to build an alert:

```text
t0Alert
├── Icon
├── t0AlertTitle
├── t0AlertDescription
└── t0AlertAction
```

## Basic

A basic alert with an icon, title and description.

::preview name="alert-basic" previewClass="h-auto sm:h-72 p-6"

## Destructive

Use `variant="destructive"` to create a destructive alert.

::preview name="alert-destructive" previewClass="h-auto sm:h-72 p-6"

## Action

Use `t0AlertAction` to add a button or other action element to the alert.

::preview name="alert-action" previewClass="h-auto sm:h-72 p-6"

## Custom Colors

You can customize the alert colors by adding custom classes such as `bg-amber-50 dark:bg-amber-950` to the `t0Alert` element.

::preview name="alert-colors" previewClass="h-auto sm:h-72 p-6"

## RTL

To enable RTL support in t0-ui, see the [RTL configuration guide](/docs/rtl).

::preview name="alert-rtl" direction="rtl" previewClass="h-auto sm:h-72 p-6"

## Dismissible

An alert has no close button of its own. Put one in `t0AlertAction`, and keep the alerts in a list. `presenceList` holds an alert that left the list until its exit is over. Add it with the CLI:

```bash
npx shadcn@4.24.1 add @t0/presence
```

::preview name="alert-dismiss" previewClass="h-auto sm:h-96 p-6"

The alert folds away, so the content below moves up with it. Three things make that work:

- The outer element has the two `grid-rows-[0fr]` classes and the `t0Presence` directive.
- Its one child has `min-h-0 overflow-clip`, so it can shrink to nothing.
- The space under the alert is padding inside that child. A margin, or a `gap` on the parent, stays until the alert is gone and then jumps.

When the alert with focus goes, focus moves to the close button of the next alert, else of the one before. After the last alert it moves to the parent element, so give that element a name with `aria-label`. Give each close button a name that says which alert it closes.

## Changing Status

Draw every state of a status at once, and fade between them. The text uses `motion-swap`, where the children with `inert` are out. The icons stay direct children of the alert, so it still sizes them and makes their column.

::preview name="alert-status" previewClass="h-auto sm:h-72 p-6"

The alert keeps the height of its longest text, so the content below does not move. `role="status"` replaces the `alert` role here. A screen reader then finishes its sentence before it reads the new status. Keep `role="alert"` for a message that has to interrupt.

## API Reference

### Alert

The `t0Alert` directive goes on a `div` and displays a callout for user attention. It sets `role="alert"`. Put the icon first, as a direct child `<svg>`, and the alert makes a column for it.

| Input     | Type                         | Default     |
| --------- | ---------------------------- | ----------- |
| `variant` | `"default" \| "destructive"` | `"default"` |
| `class`   | `ClassValue`                 | -           |

### AlertTitle

The `t0AlertTitle` directive displays the title of the alert.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

### AlertDescription

The `t0AlertDescription` directive displays the description or content of the alert.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

### AlertAction

The `t0AlertAction` directive displays an action element (like a button) positioned absolutely in the top-right corner of the alert. Put it last; the alert keeps room for it.

| Input   | Type         | Default |
| ------- | ------------ | ------- |
| `class` | `ClassValue` | -       |

---
title: Shortcut Recorder
description: A field that records a key combination and shows it as keys.
---

::preview name="shortcut-recorder"

## Installation

:::code-tabs

:::tab value="cli" label="Command"

```bash
npx shadcn@4.24.1 add @t0/shortcut-recorder
```

:::

:::tab value="manual" label="Manual"

:::steps

::step Install the following dependencies:

```bash
npm install @ui-sdk/angular@0.1.0-beta.25 @ui-sdk/core@0.1.0-beta.25 clsx tailwind-merge
```

::step Install the required t0-ui dependencies:

```bash
npx shadcn@4.24.1 add @t0/form-touch @t0/kbd
```

::step Copy and paste the following code into your project.

::source name="shortcut-recorder" title="components/ui/shortcut-recorder/shortcut-recorder.ts"

::step Update the import paths to match your project setup.

:::

:::

:::

## Usage

```ts
import {
  ShortcutRecorder,
  ShortcutRecorderKeys,
} from '@/components/ui/shortcut-recorder/shortcut-recorder';
```

```angular-html
<button t0ShortcutRecorder [(value)]="shortcut" aria-label="Open search">
  <span t0ShortcutRecorderKeys></span>
</button>
```

Press the field to start, then press the keys. The keys show as pressed while you hold them. The first key that is not a modifier sets the shortcut and ends the recording.

| Key                     | What it does                                     |
| ----------------------- | ------------------------------------------------ |
| `Escape`                | Cancels and keeps the shortcut                   |
| `Backspace` or `Delete` | Clears the shortcut                              |
| `Tab`                   | Cancels and moves focus. Tab cannot be recorded. |

These keys can be recorded with a modifier, but for Tab. Other handlers of the page do not hear the keys while the field records.

The value is a shortcut of ui-sdk, such as `mod+shift+k`. `mod` is Command on Apple devices and Control elsewhere, so a saved shortcut works on both. Pass it to `useShortcut` to run it, and to [Kbd](/docs/components/kbd) to show it.

The browser and the system keep some keys for themselves, such as `mod+w` and `mod+q`. The page never gets those, so they cannot be recorded.

## Composition

Use the following composition to build a shortcut recorder:

```text
t0ShortcutRecorder
└── t0ShortcutRecorderKeys
```

## Run the Shortcut

Pass the same signal to `useShortcut`. The action does not run while its keys are recorded.

::preview name="shortcut-recorder-run"

## Taken Shortcuts

Listen to `(beforeValueChange)` and call `cancel()` on the keys that another action has. The field goes on recording. Say why in a `t0FieldError`, which a screen reader hears. An app that only leaves `value` as it was ends the recording, and the person is told nothing.

::preview name="shortcut-recorder-conflict"

## Clear Button

Call `clear()` from a button, because a phone or a mouse has no Backspace. Export the recorder with `#recorder="t0ShortcutRecorder"`. A button that is disabled once the field is empty needs `focusableWhenDisabled`, or the press that empties the field takes focus off the page.

::preview name="shortcut-recorder-clear"

## Single Keys

By default a shortcut needs Command, Control or Option, or is a function key. A letter alone would run while somebody types. Set `[requireModifier]="false"` where one key is enough, as in a game or a player.

::preview name="shortcut-recorder-single-key"

## Disabled

Set `disabled` on the recorder, or on the [Field](/docs/components/field) around it.

::preview name="shortcut-recorder-disabled"

## Texts

`placeholder` shows while there is no shortcut. Pass `messages` to replace the other texts, such as for another language.

```angular-html
<button t0ShortcutRecorder placeholder="Kein Kürzel" [messages]="{ prompt: 'Drücke die Tasten' }">
  <span t0ShortcutRecorderKeys></span>
</button>
```

| Message     | Type                       | Default                                             |
| ----------- | -------------------------- | --------------------------------------------------- |
| `prompt`    | `string`                   | `"Press the keys"`                                  |
| `modifier`  | `string`                   | `"Add a modifier key"`                              |
| `recording` | `string`                   | `"Recording. Press the keys, or Escape to cancel."` |
| `recorded`  | `(keys: string) => string` | `"Shortcut set to Shift Command K."`                |
| `cleared`   | `string`                   | `"Shortcut cleared."`                               |
| `canceled`  | `string`                   | `"Recording canceled."`                             |

`prompt` and `modifier` show in the field. A screen reader reads all but `prompt` aloud. `recorded` and `cleared` are read once `value` has changed.

## API Reference

### ShortcutRecorder

The `t0ShortcutRecorder` directive goes on a `button` element. Name it with a `t0FieldLabel` or an `aria-label`. The keys follow the name.

| Input             | Type                                | Default               |
| ----------------- | ----------------------------------- | --------------------- |
| `value`           | `string`                            | -                     |
| `defaultValue`    | `string`                            | -                     |
| `disabled`        | `boolean`                           | `false`               |
| `requireModifier` | `boolean`                           | `true`                |
| `placeholder`     | `string`                            | `"Record a shortcut"` |
| `messages`        | `Partial<ShortcutRecorderMessages>` | -                     |
| `class`           | `string`                            | -                     |

| Output                | Type                          |
| --------------------- | ----------------------------- |
| `(valueChange)`       | `string`                      |
| `(beforeValueChange)` | `{ value, reason, cancel() }` |
| `(recordingChange)`   | `boolean`                     |
| `(touch)`             | `void`                        |

An empty string is no shortcut. `reason` is `"record"`, `"clear-press"` or `"imperative"`.

Export it with `#recorder="t0ShortcutRecorder"` to call `start()`, `stop()` and `clear()` from the template.

### ShortcutRecorderKeys

The `t0ShortcutRecorderKeys` component goes on a `span` inside the button. It shows the keys, or the text in their place.

| Input   | Type     | Default |
| ------- | -------- | ------- |
| `class` | `string` | -       |

Use it for the button that switches a page between light and dark. To offer "system" as a third choice, use a dropdown menu or a segmented control.

Write an empty `<button t0ThemeSwitch [mode]="mode()" (modeChange)="setMode($event)"></button>`, or `[(mode)]` with a signal of `'light' | 'dark'`. The switch stores nothing and puts no class on the page. For a whole app, keep the choice with `createColorScheme` from `@ui-sdk/core`, as the docs page Dark mode shows, call `colorScheme.set($event)` in `(modeChange)`, and mirror the scheme to the `dark` class on `<html>`.

`(modeChange)` runs inside a view transition, and the app is rendered right after it. So change the theme in the listener, not after a request or a timer, or the circle opens on the old theme. The circle starts at the click, or at the middle of the button for a key. Under reduced motion, at motion level none and without view transitions the theme changes at once. Do not call `document.startViewTransition` around it.

It is a toggle button named "Dark mode", pressed while the theme is dark. Keep the name the same in both states. Set `aria-label` to translate it.

`variant` takes a button variant and is `outline` by default. `size` is `icon`, `icon-xs`, `icon-sm` or `icon-lg`. The sun and the moon are its own drawing and do not follow `iconLibrary`.

# Motion in a real browser

The specs of `projects/registry/src/lib` run in jsdom, which has no layout, no transition, no `Element.animate`, no `IntersectionObserver` and no pointer capture. The tests here run the same files with the real `motion.css` in a browser.

```bash
pnpm exec vitest run -c vitest.packages.config.ts verification/motion/            # all of them, 50 s
pnpm exec vitest run -c vitest.packages.config.ts verification/motion/flip.test.ts
```

`pnpm test:packages` runs them too.

| Test | What it holds |
| --- | --- |
| `policy` | Every utility of `motion.css` at every level and under reduced motion, `injectMotion` and `springOf`, and the list of known gaps |
| `presence` | An element enters, leaves, and turns back in the middle |
| `in-view` | Nothing on the screen is hidden when the page loads |
| `highlight` | The indicator glides to the pixel, in both directions and through a resize |
| `auto-size` | The wrapper moves to the size of its content |
| `flip` | Items glide to a new place, also from under the pointer |
| `text` | Split text, the counter and the swap |
| `gesture` | Drag, throw, snap, rubber band, a grab in the middle of a settle, and a lost pointer |

`census.json` is not part of these tests. `scripts/motion-census.ts` writes it.

## Engines

Chromium always runs. WebKit and Firefox run when Playwright's copy is installed. A missing one is skipped with a line on stderr that names the command to install it, which is a download. `T0_MOTION_ENGINES=chromium,webkit` names the engines to run instead, and then a missing one fails.

Chromium has every feature `motion.css` and the lib have a fallback for, such as `sibling-index()` and `interpolate-size`. So the `@supports` fallbacks of the stylesheet are tested only where another engine runs. The fallbacks of a script are tested in Chromium too, with `CSS.supports` stubbed through `before`.

## Adding a utility

`policy.test.ts` fails until a new `@utility` of `motion.css` is in its `CASES`. An entry holds the markup, the change that starts the motion, and whether the utility moves or only fades. All rules of the policy then run on it.

## Known gaps

ui-sdk moves some parts in a script that reads the reduced motion setting of the system and not `data-motion`. They are in `KNOWN_GAPS` of `policy.test.ts`, and each is tested to still move at level none. When a part passes the level on, its test fails: take the entry out. Do not add one.

## Writing a page

A page is an Angular app in `pages/<name>.ts`. It is type-checked with strict templates, bundled, and drawn with the stylesheets a user gets.

- It puts itself on the window with `Object.assign(globalThis, { app: this })`, and exports its class. The test writes `declare const app: App`, and reads and sets the signals of the page with `page.evaluate`.
- The classes in the page itself are in the stylesheet. Name any other file whose classes it draws in `buildPage(name, sources)`.
- Give each element a test looks at an `id`, which `probe.at` and `probe.box` take.

In the test, `describeMotion(title, source, ({ open }) => …)` gives one `describe` per engine. `open` takes the level, the setting of the system, a speed, a direction and a viewport. An error in the page or on its console fails the test.

`probe.ts` is on every page as `window.probe`. A busy machine drops frames, so a test that waits for a time or counts frames fails now and then:

- Read a motion with `probe.rest(read)`. It gives every value until the value stays the same, so the first is the start and the last is the end at any speed of the machine.
- Start reading before the change, in the same `page.evaluate`. A second call to the page comes some frames later.
- Open the page with `speed: 3` or more when the test needs values between the start and the end.
- `probe.rest` ends after 250 ms without a change. Wait for `animation.finished` where a pause in the middle can be longer.

# Motion in a real browser

The specs of `projects/registry/src/lib` run in jsdom, which has no layout, no transition, no `Element.animate`, no `IntersectionObserver` and no pointer capture. The tests here run the same files with the real `motion.css` in a browser.

```bash
pnpm exec vitest run -c vitest.packages.config.ts verification/motion/            # all of them, 5 minutes
pnpm exec vitest run -c vitest.packages.config.ts verification/motion/flip.test.ts
```

`pnpm test:packages` runs them too. CI runs the tests that draw a changed part themselves. `pnpm verify --changed` also runs the ones that reach it through another part: see "CI and agent verification" in `AGENTS.md`.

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
| `touch` | A finger and a pen on what is inside a gesture: text, a button, a link, a field, a scroller, a slider and a signature pad. And a list in a drawer. `finger.ts` says which pointer each engine can be sent |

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

`probe.ts` is on every page as `window.probe`.

## A test that holds on a busy machine

Eight workers share the machine with builds and with the tests of other worktrees. Frames come late, and two calls to the page can be 100 ms apart. A test must not read its result from the speed of the machine. A longer wait or a wider limit is no answer.

- Read a motion with `probe.rest(read)`. It gives every value until the value stays the same, so the first is the start and the last is the end at any speed of the machine. `read` runs in the frame that is drawn, so it only reads, and starts and stops nothing.
- Start reading before the change. Where the page can make the change, do both in one `page.evaluate`. Where Playwright makes it, with a key or the mouse, use `watch(page, read, act)` of `hand.ts`, which reads from before `act` until the value rests after it.
- Open the page with `speed: 6` when the test needs values between the start and the end. A transition of 150 ms then lasts 900 ms, and has some frames in its middle when each comes 100 ms late.
- Drag with `grab(page, id)` of `hand.ts`, not with `page.mouse`. `hand.move(80, 0, { ms: 60 })` is a flick whatever the machine does, because the events say how long it took. `hand.wait(200)` takes the speed away and no time.
- For a state, use `page.waitForFunction`, and not a wait of some milliseconds. A wait is for the opposite alone: that something does not happen.
- Where two motions belong together, such as a count beside its line or rows inside a box that gets smaller, call `probe.late(100)` before the change. Each frame is then 100 ms late, as on a slow phone, and motions that take their start from different clocks come apart.

`probe.rest` ends after 250 ms without a change, and not before the animations and transitions that were on at the last change are over. A motion that a script draws on each frame is not among those, so keep one that ends slowly, such as a count, at `speed: 3`, or put something that does change into what `probe.rest` reads.

When a test fails now and then, find out first whether the part is at fault. `probe.late` found two that were: the count of a gauge began before its line, and the box of a table closed before its rows had moved. `performance.now()` and the first frame of an animation are not the same time.

The `timeStamp` of a hand falls behind the clock of the page. ui-sdk starts the spring of a sheet and of a carousel at the time of the release, so after a hand lets go, check where they come to rest and not how long it takes.

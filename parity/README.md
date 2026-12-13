# parity

`pnpm parity` says whether a page of the local docs site looks like the same page of ui.shadcn.com. It compares the local page with a screenshot of the upstream page that was captured once and is never captured again.

A claim that a page matches is the output of this command and nothing else.

## Check a route

```sh
pnpm parity docs-installation                                  # every shot of one route
pnpm parity home --viewport 1440 --scheme light                # one shot
pnpm parity home docs-installation --region header,footer      # two regions of two routes
pnpm parity docs-component-button --region preview --viewport 1440
pnpm parity --all                                              # all 305 shots
```

The command builds the docs app with `pnpm build`, serves `dist/docs/browser` from its own process on a free port, and stops the server when it ends. Nothing is left running and no port is fixed.

| Option | Effect |
| --- | --- |
| `--base-url http://localhost:4300` | Judge a site that is already running, such as `ng serve`. Nothing is built. |
| `--no-build` | Serve `dist/docs/browser` as it is. Only for a build you made a moment ago. |
| `--jobs 4` | Pages captured at once. |
| `--verbose` | Print every failure in a long run. A run of 12 shots or fewer prints them anyway. |

Exit codes: 0 every shot passed, 1 a shot failed or its page is missing, 2 the command or the harness is wrong, 3 `BASELINE MODIFIED`.

## Routes, shots and regions

`parity/routes.json` lists all of it.

- **Route.** An id, the local path, and the upstream path that stands for it. The 11 main routes are `home`, `docs`, `docs-installation`, `docs-components`, `docs-theming`, `docs-cli`, `blocks`, `charts-area`, `colors`, `create` and `examples-dashboard`. The 65 component routes are `docs-component-<name>`. Upstream has no ui-sdk docs, so the local `/docs/components/<name>` is judged against the Base UI page `/docs/components/base/<name>`.
- **Shot.** One viewport width in one color scheme, named `1440-light`. A main route has ten: 390, 768, 1024, 1440 and 1920 wide, each in light and dark. A component route has three: `1440-light`, `1440-dark`, `390-light`. The image is the viewport at the top of the page, at device scale factor 1.
- **Region.** A named element, found with one selector on both sites: `header`, `hero`, `cards`, `footer`, `sidebar`, `title-block`, `toc`, `preview`, `code-chrome`, `prose`, `tokens`. Each route lists the regions it has. Your page must render an element that the region's selector matches, so port the upstream classes and `data-slot` attributes as they are.

Without `--region` a shot passes when all of these hold:

1. No more than 1% of the unmasked pixels of the viewport image differ (`maxDiffPixelRatio` 0.01), unless the route does not claim the viewport image at this shot's viewport.
2. Every region of the route has its box within 2px of the upstream box, on each rect field the route claims.
3. Every region whose pixels the route claims has its own image, cut from the page at the region's box and at most 2000px tall, differ in no more than 1% of its unmasked pixels.
4. A region that upstream hides at this shot is hidden locally, and one that it shows is shown. No claim turns this rule off.

With `--region a,b` only rules 2 to 4 run, for those regions. The `tokens` region has no box. It passes when every design token in the `tokens` list of routes.json, and the body text styles, resolve to the upstream values.

Below 2000px from the top of a region nothing is compared in pixels.

### Which pixels are a region's own

A region's image on disk is cut from the floor of the element's top and left edges to the ceiling of its bottom and right edges. An element 56px tall at y 1753.75 gets an image of 57 rows, and the same element at y 1876 gets one of 56. Chromium paints the element's box from the nearest whole pixel of each edge, so the extra row belongs to whatever is above the element. Rule 3 judges the element's pixels, not the fraction in its position:

1. Each side's image is cut down to the box its element paints, from `round(edge)` to `round(edge)`. This drops at most one row or column at each edge, and only one that the element covers less than half of.
2. If the two painted boxes then differ by exactly one row and the two elements measure less than 1px apart in height, the last row of the taller one is left out. A height of 410.5px paints 410 rows at one fraction and 411 at another. The same holds for columns and width.
3. Any other difference in size is compared as before: on the larger canvas, with every pixel that only one side has counted as different.

A region that is really a row taller measures 1px or more apart, so step 2 does not apply and the row counts against it. The ratio is taken over the painted box, which is never larger than the image on disk, so a differing pixel weighs as much as before or more. The tests are in `verification/parity/painted-box.test.ts`.

## What a route claims

`pnpm parity` judges the claim written in routes.json and nothing else. The operator confirmed the claim on 2026-12-08. A route claims every region it lists in full, which is all four rect fields and the pixels, except where one of these fields says otherwise:

| Field | Where | Meaning |
| --- | --- | --- |
| `rect` | a region in `regions` | The rect fields judged on every route: some of `x`, `y`, `width`, `height`. |
| `pixels` | a region in `regions` | `false` when the region's own image is not compared on any route. |
| `claims.<region>.rect` | a route | Replaces the region's `rect` on this route. |
| `claims.<region>.pixels` | a route | Replaces the region's `pixels` on this route. |
| `claims.<region>.viewports` | a route | Optional. The viewport widths the claim applies at, such as `[390]`. At every other viewport the region is judged as it is defined. |
| `claims.<region>.why` | a route | Required. Why this route claims less. |
| `viewportImage` | a route | `{"claimed": false, "why": "..."}` when rule 1 does not run on this route. A route that claims the viewport image has no such field. |
| `viewportImage.viewports` | a route | Optional. The viewport widths at which rule 1 does not run. At every other viewport it runs. |

A claim or a `viewportImage` without `viewports` applies at every viewport. Give `viewports` when the difference shows at some widths only, so the other shots stay judged in full. Both color schemes of a listed width are covered.

Every check is printed, also one that claims less. A region claimed in part prints what it still claims, and a viewport image that is not claimed says so:

```
PASS        docs-component-bubble 1440-light  shot not claimed, header, footer, sidebar, title-block, toc, prose[x,y,width], preview[x,y,width], code-chrome[x,width,height,pixels]
```

A claim scoped to viewports prints that way only at its viewports. The chart page prints `preview[x,y,width,height]` at `390-light` and plain `preview` at both 1440 shots.

The claims that are less than full:

| Routes | Region | Claimed | Why |
| --- | --- | --- | --- |
| every docs route | `prose` | x, y, width | Angular wording, examples and API tables change the article's length and text. |
| `home` | `cards` | x, width | Upstream draws the landing cards in the rhea style. The `landing-cards` mask takes them out of the viewport image. A spec of the landing page owns the card count and order, because a capture holds neither. |
| `home` | `footer` | x, width, height, pixels | The footer's y is the length of the card grid above it, which is not claimed. |
| `blocks`, `blocks-sidebar`, `blocks-login`, `blocks-signup` | `footer` | x, width, height, pixels at 1024 | Upstream's Open in v0 button, which is not ported, wraps the toolbar over login-03 at 1024, so the footer sits 8px higher. |
| `blocks` | viewport image | not claimed at 390 and 768 | Below `lg` upstream shows a stored picture of each block and the local page draws the block itself, scaled. |
| `docs-component-attachment`, `-bubble`, `-code-block`, `-drawer`, `-marker`, `-message`, `-message-scroller`, `-trace` | `preview` | x, y, width | Upstream draws these eight demos in rhea, and bubble and message in theme-blue as well. |
| the same eight | `code-chrome` | x, width, height, pixels | The strip's y is the height of the demo frame above it, which these pages do not claim. The operator took it out of the claim on 2026-12-08. |
| the same eight, `create` | viewport image | not claimed | The demo or the body in another style is in the first viewport at every shot. |
| `docs-component-sidebar` | viewport image | not claimed at 390 | Below `md` upstream shows a cropped picture of its desktop demo, and the local page draws the working demo. Every region is judged at 390, and the image is claimed at 1440. The operator accepted this on 2026-12-08. |
| `docs-component-chart` | `preview` | x, y, width, height at 390 | Upstream's lead demo uses the new-york-v4 card, whose title is larger and semibold, and the local demo uses the registry card. The pixels are claimed at 1440. The operator accepted this on 2026-12-08. |

`docs-component-direction` does not list `code-chrome`. Upstream's page has install tabs for a `direction` item, and the local registry has no such item, so the local page has no tabbed code block.

A region can also list `upstreamOnlyRows`: rows upstream draws that the local page does not have. Each names a mask and a `top`, and the row is the rect that mask recorded in the baseline `top` px below the region's top. Before the region's pixels are compared, the upstream image loses the rows from that rect's top to the top of the mask's next rect, so the rows below line up, and the local image loses as many rows at its bottom. A shot whose baseline has no rect there is compared whole. The box and rule 1 are judged as before. The one such row is the AI Elements row of the sidebar's Sections group, which the operator took out of the claim on 2026-12-08. The tests are in `verification/parity/upstream-only-rows.test.ts`.

`create` claims its header and that the footer is hidden, as upstream hides it. A page with no route here, such as `/typeset`, `/view/<name>` or `/preview/ui-sdk/preview`, has no baseline and no parity claim.

routes.json does not load when it would judge less than it says. A claim must name a region of its route, give a `why`, change `rect` or `pixels`, and leave at least one rect field or the pixels claimed. To drop a region, take it out of the route's `regions`. A `viewports` list must name widths the route has shots at, must not be empty, and must not name every width of the route, which is what leaving the field out means. A field name the harness does not know is an error, on a route, on a claim and on `viewportImage`, so a misspelled field cannot fall back to a default. The tests are in `verification/parity/claims.test.ts`, and `pnpm test:packages` runs them.

## Read a failure

```
FAIL        home 1440-light  shot 43.118% FAIL, header FAIL, hero FAIL, cards FAIL, footer, tokens FAIL
  shot: 558718 of 1295790 unmasked pixels differ, 43.118%. The limit is 1.000%. 0.012% of the shot is masked.
    upstream parity/baseline/home/1440-light.png
    local    parity/out/home/1440-light.local.png
    diff     parity/out/home/1440-light.diff.png
  header rect.height: 64 upstream, 57 local, off by 7px (limit 2px)
    hint: padding-top: 0px upstream, 12px local
  cards was not found locally: nothing matches main .theme-neutral
  token --radius: 10px upstream, 8px local
```

- The first line names the shot and every check. A check without `FAIL` passed.
- A `rect` line gives the field, both values and the distance. Fix layout first: a box that moved makes every pixel under it differ.
- A `hint` line is a computed style that differs on the region's element. Hints explain a failure and never cause one.
- `was not found locally` means no element matches the selector. Add the upstream class or `data-slot`.
- `MISSING` means the local site has no page at the route's path: the router sent the browser elsewhere or the server answered with an error.
- `NO BASELINE` means upstream has no page for the route. It does not fail the run.

Open the three images side by side. In the diff image the differing pixels are red, the masks are flat grey, and everything that matches is faded.

Everything goes to `parity/out/`, which git ignores: `<route>/<shot>.local.png`, `<route>/<shot>.diff.png`, `<route>/<shot>.<region>.local.png`, `<route>/<shot>.<region>.diff.png`, `<route>/<shot>.local.dom.json`, and `summary.txt` and `summary.json` for the last run. The upstream side is `parity/baseline/<route>/<shot>.png`, `<shot>.<region>.png` and `<shot>.dom.json`, which holds the box and computed styles of each region.

## Masks

A mask is a selector for a part of the page that differs on purpose, such as code samples, the star count and prose that names React. The pixels under a mask are left out on both sides: the harness masks the box the element has upstream and the box it has locally. The share of masked pixels is printed with every failed shot. The masks and the reason for each are in the `masks` object of routes.json.

**Only the orchestrator adds or changes a mask, a region, a claim, a selector or a threshold in routes.json, and it logs each one in `decisions.tsv`.** If your page cannot pass without a new mask or a smaller claim, do not add it. Report the route, the shot, the element and why it must differ.

A mask added after the baseline was sealed covers only the box the element has locally, because the upstream boxes were recorded at capture time. To claim less of a region, prefer a `claims` entry, which needs no box. `landing-cards` is the one mask added after the seal.

## The baseline is never edited

`parity/baseline/` was captured from ui.shadcn.com once. `parity/baseline/capture.json` holds the capture date, the URL and time of every shot, the browser, and the noise floor. `parity/baseline/SHA256SUMS` seals every file, and the files are read-only.

- Every `pnpm parity` run checks the sums first. A changed, added or deleted file prints `BASELINE MODIFIED` and exits 3 before anything is judged. Restore with `git checkout -- parity/baseline`.
- `pnpm parity:baseline --check` runs that check alone.
- `pnpm parity:baseline` refuses to capture over a sealed baseline.
- If a baseline image looks wrong, stop and report it. Do not edit it, do not capture it again, and do not restructure a component so that a diff passes.

### Add a route the baseline does not have

A page that got its route in routes.json after the seal has no baseline folder. Only the orchestrator adds one, with the operator's approval:

```sh
pnpm parity:baseline --add docs-component-typography docs-component-direction
```

`--add` captures the named routes from their `upstream` paths with the capture code, clock, viewports, shot sets, regions and masks of routes.json, into a temp folder. When every named route is captured it moves the folders into `parity/baseline/`, makes the files read-only, and appends one line per new file to the end of `SHA256SUMS`. It changes no file that was there and no line of the sums, so `git diff parity/baseline/SHA256SUMS` shows added lines only. It also saves an image of every region that has a box, as the first capture did, whether or not its pixels are claimed today.

It only adds. It refuses, and writes nothing for any named route, when:

| Case | Exit |
| --- | --- |
| The baseline fails its sums check. Nothing is captured. | 3 |
| A route id is not in routes.json, or no route is named. | 2 |
| A named route has a folder in the baseline or a line in `SHA256SUMS`. An existing route is never captured again. | 1 |
| Upstream answers a named route with an error status or sends the browser to another path. No other page is captured in its place. | 1 |
| A region of a named route matches nothing upstream at any shot, which is what a not-found page served with status 200 looks like. | 1 |

A run that fails or is stopped while it captures leaves the baseline as it was. The move and the append at the end run without a pause, and if one of them fails the run takes its files and lines out again.

`capture.json` has a line in `SHA256SUMS`, so it is never rewritten. Each `--add` run writes its own record beside it, `parity/baseline/capture.added.<start time>.json`, sealed by a line of its own. It has the fields of `capture.json` and a `routes` list: the date, the URL and time of every new shot, the browser, and the noise floor of the new pages, measured by capturing the first shot of each a second time. To learn when a route was captured, look for its id in `capture.json` first and then in the `capture.added.*.json` files.

`--dir <folder>` and `--routes <file>` point the command at another baseline and another routes file. The tests in `verification/parity/baseline-add.test.ts` use them to run it on a small baseline in a temp folder against a server of their own.

The code follows the clone of the upstream repository and the pixels follow the baseline. Where the two disagree, report it.

## How a capture is made deterministic

Both sides are captured by the same function, `parity/lib/capture.ts`:

- Chromium from Playwright, a fixed viewport, device scale factor 1, locale `en-US`, time zone UTC, a plain Chrome user agent.
- `prefers-reduced-motion: reduce`, and a style sheet that turns off every animation and transition, hides the caret and hides scrollbars.
- The color scheme is set through `prefers-color-scheme` and through local storage: `theme` for upstream, `t0-color-scheme` locally. `config` is removed, so the install tabs show their defaults.
- The page clock starts at the `clock` instant of routes.json and then runs, so a card that prints today prints the same day on every capture.
- Fonts are awaited. Lazy images and iframes are made eager, the page is scrolled once from top to bottom, images and iframes are awaited, every loaded iframe gets its `load` event again, and the page is scrolled back to the top.
- The screenshot is taken once three in a row are the same bytes. If that never happens the shot is marked unstable in its `.dom.json`.
- The upstream create page is captured with its first-visit welcome dialog dismissed (`shadcn-create-welcome-dialog` in local storage).

The noise floor is in `capture.json`: a sample of upstream pages was captured a second time and judged against the first like a local page. The threshold of 1% sits above that floor, and what it has to absorb is the text rendering of two different font files and builds, not capture noise. Captures depend on the operating system's font rasterizer. The baseline was made on macOS, so judge on macOS.

## Prove the harness

```sh
pnpm parity home --self-test
```

It proves that the harness can pass and can fail. An image against itself passes. An image with 2% of its pixels changed fails, with 0.5% it passes, and with the 2% under a mask it passes. A header 2px taller passes and 3px taller fails. Then it copies the local build twice into a scratch folder, checks that two captures of the unchanged copy agree, renames one class of the header in the files of the other copy, and expects the header region to fail against the unchanged capture. It exits 0 when every expectation holds.

## Files

| Path | What it is |
| --- | --- |
| `routes.json` | Routes, shots, regions, claims, masks, tokens, thresholds. Orchestrator only. |
| `check.ts` | `pnpm parity` |
| `baseline.ts` | `pnpm parity:baseline` |
| `lib/capture.ts` | One deterministic capture |
| `lib/model.ts` | The shape of routes.json, its validation, and what a route claims of a region |
| `lib/judge.ts` | Pixel, box and token verdicts |
| `lib/sums.ts` | The seal |
| `lib/serve.ts` | The static server for the local build |
| `baseline/` | The sealed upstream captures. Never edited. `--add` puts new routes beside them. |
| `starting-score.txt` | The `--all` summary from the day the harness was built, before routes.json held claims |
| `out/` | Output of the last run. Not committed. |

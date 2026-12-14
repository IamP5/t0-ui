import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium, type Browser, type Page } from '@playwright/test';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { scrollFadeSizeUtilities, scrollFadeUtilities } from './compile';
import { compileMotion, defaultMotionTokens, motionLevelVars, motionLevels, motionUtilities, type MotionLevel, type MotionUtility } from './index';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const utilities = Object.keys(motionUtilities);
const fades = Object.keys(scrollFadeUtilities);
const fadeSizes = scrollFadeSizeUtilities.flatMap((name) => [`${name}-6`, `${name}-[30px]`, `${name}-[25%]`]);
/** One scroller each: every fade alone, every size on the fade it sizes, and `scroll-fade-none` on both kinds of fade. */
const fadeCases = [
  ...fades,
  ...fadeSizes.map((size) => `${size.startsWith('scroll-fade-s-') || size.startsWith('scroll-fade-e-') ? 'scroll-fade-x' : 'scroll-fade'} ${size}`),
  ...fadeSizes.filter((size) => /^scroll-fade-[tbse]-/.test(size)).map((size) => `${size.slice(0, 'scroll-fade-t'.length)} ${size}`),
  'scroll-fade-y scroll-fade-none',
  'scroll-fade-b scroll-fade-none',
];
/** A name of shadcn's that an app sets itself, which the fade reads before anything a utility wrote. */
const fadeAppCases = [
  ['scroll-fade-y', '--scroll-fade-size: 30px'],
  ['scroll-fade-y scroll-fade-6', '--scroll-fade-b-size: 10%'],
  ['scroll-fade-b', '--scroll-fade-b-size: 10%'],
  ['scroll-fade-x', '--scroll-fade-mask: none'],
] as const;
const cssClass = (name: string) => `.${name.replace(/[[\]%]/g, '\\$&')}`;

/** The text between the braces of the first rule whose selector is exactly `selector`. */
function ruleBody(css: string, selector: string): string {
  const start = css.indexOf(`${selector} {`);
  if (start < 0) return '';
  let depth = 0;
  for (let i = css.indexOf('{', start); i < css.length; i++) {
    if (css[i] === '{') depth++;
    if (css[i] === '}' && --depth === 0) return css.slice(css.indexOf('{', start) + 1, i);
  }
  return '';
}

/** Utilities that write one transition for every property the motion layer moves. */
const drivers = ['motion-presence', 'motion-effects', 'motion-press', 'motion-morph'];
/** Utilities that write the transition of their own properties. */
const owners = ['motion-collapse', 'motion-indicator', 'motion-fold', 'motion-wipe', 'motion-draw', 'motion-reveal', 'motion-roll', 'motion-follow'];
const loops = ['motion-pulse', 'motion-spin', 'motion-marquee'];
/** Where the rule that reads the knobs of a utility is, for the two that style their children. */
const selectorOf = (name: string) => (name === 'motion-stagger' ? '.motion-stagger > *' : `.${name}`);

/** The entries of a CSS list, split at the commas that stand in no parentheses. */
function entries(list: string): string[] {
  const found = [''];
  let depth = 0;
  for (const char of list.replace(/\s+/g, ' ')) {
    depth += char === '(' ? 1 : char === ')' ? -1 : 0;
    if (char === ',' && depth === 0) found.push('');
    else found[found.length - 1] += char;
  }
  return found.map((entry) => entry.trim());
}

// The classes of the two parts that pair a slide with a direction of their own, as the parts write them.
const navigationContent = readFileSync(join(repo, 'projects/registry/src/styles/style-nova.css'), 'utf8').match(/\.cn-navigation-menu-content \{\s*@apply ([^;]+);/)![1]!;
const sheetContent = readFileSync(join(repo, 'projects/registry/src/ui/sheet/sheet.ts'), 'utf8').match(/'cn-sheet-content ([^']+)'/)![1]!;

describe('motion.css compiled by Tailwind', () => {
  let dir: string;
  let out: string;
  let upstream: string;

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 't0-motion-'));
    const probe = [...utilities, 'animate-caret-blink', 'shimmer', ...fades, ...fadeSizes, 'scroll-fade-none', 'no-scrollbar', 'ease-motion-standard', 'ease-motion-spring-bouncy', 'duration-motion-fast', 'duration-motion-morph', 'ease-motion-morph', 'transition-colors', navigationContent, sheetContent];
    writeFileSync(join(dir, 'probe.html'), `<div class="${probe.join(' ').replaceAll('"', "'")}"></div>`);
    writeFileSync(join(dir, 'motion.css'), compileMotion());
    writeFileSync(
      join(dir, 'input.css'),
      [
        `@import "${join(repo, 'node_modules/tailwindcss/index.css')}" source(none);`,
        `@source "${join(dir, 'probe.html')}";`,
        `@import "${join(dir, 'motion.css')}";`,
      ].join('\n'),
    );
    writeFileSync(
      join(dir, 'upstream.css'),
      [
        `@import "${join(repo, 'node_modules/tailwindcss/index.css')}" source(none);`,
        `@source "${join(dir, 'probe.html')}";`,
        `@import "${join(repo, 'node_modules/shadcn/dist/tailwind.css')}";`,
      ].join('\n'),
    );
    const build = (input: string) => {
      execFileSync('pnpm', ['exec', 'tailwindcss', '-i', join(dir, `${input}.css`), '-o', join(dir, `${input}.out.css`)], { cwd: repo, stdio: 'pipe' });
      return readFileSync(join(dir, `${input}.out.css`), 'utf8');
    };
    out = build('input');
    upstream = build('upstream');
  }, 60_000);

  afterAll(() => rmSync(dir, { recursive: true, force: true }));

  it.each(utilities)('emits a rule for %s', (name) => {
    expect(ruleBody(out, selectorOf(name))).not.toBe('');
  });

  it.each(utilities)('lets each per-instance variable of %s reach its rule', (name) => {
    for (const knob of motionUtilities[name as keyof typeof motionUtilities].knobs) {
      // A keyframe reads the variables of the element it animates.
      expect(ruleBody(out, selectorOf(name)) + ruleBody(out, `@keyframes ${name}`)).toContain(`var(${knob}`);
    }
  });

  it('scales every driver duration with --motion-speed', () => {
    for (const name of [...drivers, ...owners, 'motion-swap']) {
      const body = ruleBody(out, `.${name}`);
      const durations = body.match(/transition-duration: ([^;]+);/)![1]!;
      for (const d of entries(durations)) {
        // The morph slot of the driver is 0s, unless motion-morph writes it, already scaled.
        if (d === 'var(--_motion-mo-t, 0s)') continue;
        const [, variable] = d.match(/^var\((--_motion-[a-z-]+)\)$/) ?? [];
        expect(variable ? body.match(new RegExp(`${variable}: ([^;]+);`))![1] : d).toContain('var(--motion-speed)');
      }
    }
    const slot = ruleBody(out, '.motion-morph').match(/--_motion-mo-t: [^;]+;/g)!;
    expect(slot).toHaveLength(2);
    for (const value of slot) expect(value).toContain('var(--motion-speed) * var(--motion-movement)');
  });

  it('gives every driver utility the same transition, so their order in the stylesheet never matters', () => {
    const shared = (name: string) => ruleBody(out, `.${name}`).match(/transition-[a-z-]+: [^;]+;/g)!.join('\n');
    for (const name of drivers) expect(shared(name)).toBe(shared('motion-presence'));
    for (const name of drivers.filter((driver) => driver !== 'motion-morph')) expect(ruleBody(out, `.${name}`)).not.toMatch(/--_motion-mo-[te]:/);
  });

  it('blinks the caret of an OTP input as tw-animate-css does, at the speed of the motion level', () => {
    expect(ruleBody(out, '.animate-caret-blink')).toContain('animation: caret-blink calc(1.25s * var(--motion-speed)) ease-out infinite');
    const frames = ruleBody(out, '@keyframes caret-blink').replace(/\s+/g, ' ');
    expect(frames).toContain('0%, 70%, 100% { opacity: 1; }');
    expect(frames).toContain('20%, 50% { opacity: 0; }');
  });

  it('sweeps a shimmer as the shadcn package does, at the speed of the motion level, and not at all under reduced motion', () => {
    const body = ruleBody(out, '.shimmer');
    expect(body).toContain('animation: tw-shimmer calc(var(--shimmer-duration, 2s) * var(--motion-speed) * var(--motion-movement)) linear infinite');
    expect(body).toContain('background-clip: text');
    expect(body).toContain('-webkit-text-fill-color: var(--shimmer-text-fill, transparent)');
    const frames = ruleBody(out, '@keyframes tw-shimmer').replace(/\s+/g, ' ');
    expect(frames).toContain('from { background-position: 100% 0; }');
    expect(frames).toContain('to { background-position: 0 0; }');
  });

  it.each([
    ['scroll-fade-x', 'inline', 's', 'e'],
    ['scroll-fade-y', 'y', 't', 'b'],
  ])('fades the two ends of a scroller with %s, on a scroll timeline', (name, axis, start, end) => {
    const body = ruleBody(out, `.${name}`);
    expect(body).toMatch(/mask-image: var\(--scroll-fade-mask, var\(--_motion-scroll-fade-mask, var\(--_motion-scroll-fade-(inline|block)\)\)\)/);
    expect(body).toContain(`animation: scroll-fade-reveal-${start} 1ms ease-in-out, scroll-fade-reveal-${end} 1ms ease-in-out`);
    expect(body).toContain(`animation-timeline: scroll(self ${axis}), scroll(self ${axis})`);
    expect(ruleBody(out, `@keyframes scroll-fade-reveal-${start}`).replace(/\s+/g, ' ')).toContain(`from { --_motion-scroll-fade-${start}: 0px; }`);
    expect(ruleBody(out, `@keyframes scroll-fade-reveal-${end}`).replace(/\s+/g, ' ')).toContain(`to { --_motion-scroll-fade-${end}: 0px; }`);
  });

  it.each([...fades, ...fadeSizes, 'scroll-fade-none'])('emits a rule for %s, as the shadcn package does', (name) => {
    expect(ruleBody(upstream, cssClass(name))).not.toBe('');
    expect(ruleBody(out, cssClass(name))).not.toBe('');
  });

  it('draws on a scroller the mask the rule of the shadcn package draws, at the start, the middle and the end of the scroll', async () => {
    const scrollers = ['ltr', 'rtl'].flatMap((dir) =>
      [...fadeCases.map((names) => [names, ''] as const), ...fadeAppCases].map(
        ([names, set]) => `<div dir="${dir}" class="${names}" data-set="${set}" style="width: 200px; height: 200px; overflow: auto; ${set}"><div style="width: 1000px; height: 1000px"></div></div>`,
      ),
    );
    const browser = await chromium.launch();
    try {
      const masks = async (css: string) => {
        const page = await browser.newPage();
        await page.setContent(`<style>${css}</style>${scrollers.join('')}`);
        const read = await page.evaluate(async () => {
          const frame = () => new Promise((done) => requestAnimationFrame(() => requestAnimationFrame(done)));
          const result: Record<string, string[]> = {};
          for (const el of document.querySelectorAll<HTMLElement>('body > div')) {
            const key = `${el.dir} ${el.className}${el.dataset['set'] ? ` ${el.dataset['set']}` : ''}`;
            result[key] = [];
            for (const part of [0, 0.5, 1]) {
              el.scrollTop = part * (el.scrollHeight - el.clientHeight);
              el.scrollLeft = (el.dir === 'rtl' ? -part : part) * (el.scrollWidth - el.clientWidth);
              await frame();
              result[key].push(getComputedStyle(el).maskImage);
            }
          }
          return result;
        });
        await page.close();
        return read;
      };
      const [ours, theirs] = [await masks(out), await masks(upstream)];
      expect(Object.keys(ours)).toHaveLength(2 * (fadeCases.length + fadeAppCases.length));
      expect(ours).toEqual(theirs);
      for (const dir of ['ltr', 'rtl']) {
        // The comparison above would also hold for two stylesheets that draw nothing.
        for (const name of fades) {
          const [start, middle, end] = ours[`${dir} ${name}`]!;
          expect(start).toContain('linear-gradient(');
          expect(new Set([start, middle, end]).size).toBeGreaterThan(1);
        }
        expect(ours[`${dir} scroll-fade-b`]![0]).toContain('calc(100% - min(12%, 40px))');
        expect(ours[`${dir} scroll-fade-b scroll-fade-b-[30px]`]![0]).toContain('calc(100% - 30px)');
        expect(ours[`${dir} scroll-fade-b`]![2]).not.toEqual(ours[`${dir} scroll-fade-b`]![0]);
        expect(ours[`${dir} scroll-fade-y scroll-fade-none`]).toEqual(['none', 'none', 'none']);
        expect(ours[`${dir} scroll-fade-y --scroll-fade-size: 30px`]![1]).toContain('calc(100% - 30px)');
        expect(ours[`${dir} scroll-fade-x --scroll-fade-mask: none`]).toEqual(['none', 'none', 'none']);
      }
      expect(ours['rtl scroll-fade-s']![1]).toContain('to left');
      expect(ours['rtl scroll-fade-l']![1]).toContain('to right');
    } finally {
      await browser.close();
    }
  }, 60_000);

  describe('in Chromium', { timeout: 30_000 }, () => {
    let browser: Browser;
    beforeAll(async () => void (browser = await chromium.launch()), 60_000);
    afterAll(() => browser?.close());

    /** Runs `read` on a page that holds `body` under the compiled stylesheet. */
    async function on<T>(body: string, read: (page: Page) => Promise<T>, { reduced = false, css = out } = {}): Promise<T> {
      const page = await browser.newPage({ reducedMotion: reduced ? 'reduce' : 'no-preference' });
      try {
        await page.setContent(`<!doctype html><style>${css}</style>${body}`);
        return await read(page);
      } finally {
        await page.close();
      }
    }
    const styleOf = (page: Page, selector: string, property: string) =>
      page.evaluate(([s, p]) => getComputedStyle(document.querySelector(s!)!).getPropertyValue(p!), [selector, property]);
    /** The computed value halfway through every transition and animation that runs on `selector`. */
    const midway = (page: Page, selector: string, change: string, property: string) =>
      page.evaluate(
        ([s, c, p]) => {
          const el = document.querySelector<HTMLElement>(s!)!;
          getComputedStyle(el).getPropertyValue(p!);
          new Function('el', c!)(el);
          getComputedStyle(el).getPropertyValue(p!);
          for (const running of el.getAnimations()) {
            running.pause();
            running.currentTime = (running.effect!.getComputedTiming().endTime as number) / 4;
          }
          return getComputedStyle(el).getPropertyValue(p!);
        },
        [selector, change, property],
      );
    const seconds = (list: string) => list.split(', ').map(parseFloat);

    it.each([...drivers, ...owners])('scales the transition of %s with the speed, and stops it at 0', async (name) => {
      const times = (speed: number) =>
        on(`<div style="--motion-speed: ${speed}"><div class="${name}"></div></div>`, async (page) => seconds(await styleOf(page, `.${name}`, 'transition-duration')));
      const [one, two, none] = [await times(1), await times(2), await times(0)];
      expect(Math.max(...one)).toBeGreaterThan(0);
      two.forEach((time, i) => expect(time).toBeCloseTo(one[i]! * 2, 4));
      expect(Math.max(...none)).toBe(0);
    });

    it.each(['motion-presence', 'motion-effects', 'motion-press'])('leaves size and shape without a transition beside %s', async (name) => {
      const read = await on(`<div class="${name}"></div>`, async (page) => ({
        properties: (await styleOf(page, `.${name}`, 'transition-property')).split(', '),
        times: seconds(await styleOf(page, `.${name}`, 'transition-duration')),
      }));
      for (const property of ['width', 'height', 'grid-template-rows', 'clip-path', 'border-radius', 'stroke-dashoffset', 'translate', 'rotate']) {
        expect(read.properties).toContain(property);
        expect(read.times[read.properties.indexOf(property)]).toBe(0);
      }
      expect(read.times[read.properties.indexOf('scale')]).toBeGreaterThan(0);
    });

    it('morphs a size written as width, as inline-size or as block-size, and jumps under reduced motion', async () => {
      const box = '<div class="motion-morph" style="width: 100px; height: 100px"></div>';
      for (const [written, read] of [['width', 'width'], ['inlineSize', 'width'], ['blockSize', 'height']] as const) {
        const change = `el.style.${written} = '200px'`;
        const size = parseFloat(await on(box, (page) => midway(page, '.motion-morph', change, read)));
        expect(size, written).toBeGreaterThan(100);
        expect(size, written).toBeLessThan(200);
        expect(await on(box, (page) => midway(page, '.motion-morph', change, read), { reduced: true })).toBe('200px');
      }
    });

    it('never takes a morph past its size, at any level', async () => {
      for (const level of Object.keys(motionLevels)) {
        const widths = await on(`<div data-motion="${level}"><div class="motion-morph" style="width: 100px; height: 1px"></div></div>`, (page) =>
          page.evaluate(() => {
            const el = document.querySelector<HTMLElement>('.motion-morph')!;
            const width = () => parseFloat(getComputedStyle(el).width);
            width();
            el.style.width = '200px';
            width();
            const [running] = el.getAnimations();
            if (!running) return [width()];
            running.pause();
            const end = running.effect!.getComputedTiming().endTime as number;
            return Array.from({ length: 101 }, (_, i) => ((running.currentTime = (end * i) / 100), width()));
          }),
        );
        expect(widths.length, level).toBe(level === 'none' ? 1 : 101);
        expect(Math.max(...widths), level).toBeLessThanOrEqual(200);
      }
    });

    it('presses a button by scale, so it adds to a popup that zooms in and to its own entrance', async () => {
      const popup = (inner: string) => `<div class="motion-presence motion-zoom" data-starting-style style="width: 300px; height: 200px; transition: none">${inner}</div>`;
      const button = (attributes = '', classes = '') => `<button class="motion-press ${classes}" style="transition: none" ${attributes}>Save</button>`;
      const press = (body: string) =>
        on(body, async (page) => {
          const box = (await page.locator('button').boundingBox())!;
          await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
          await page.mouse.down();
          const pressed = (await page.locator('button').boundingBox())!;
          return {
            scale: await styleOf(page, 'button', 'scale'),
            transform: await styleOf(page, 'button', 'transform'),
            popup: (await page.locator('.motion-zoom').count()) ? await styleOf(page, '.motion-zoom', 'transform') : undefined,
            ratio: pressed.width / box.width,
          };
        });
      const inside = await press(popup(button()));
      expect(inside).toMatchObject({ scale: '0.97', transform: 'none', popup: 'matrix(0.96, 0, 0, 0.96, 0, 0)' });
      expect(inside.ratio).toBeCloseTo(0.97, 2);
      // On one element: the entrance holds `transform`, the press `scale`.
      const same = await press(button('data-starting-style', 'motion-presence motion-zoom'));
      expect(same).toMatchObject({ scale: '0.97', transform: 'matrix(0.96, 0, 0, 0.96, 0, 0)' });
      expect(same.ratio).toBeCloseTo(0.97, 2);
    });

    it('presses no trigger of a popup, and no disabled control', async () => {
      for (const attributes of ['aria-haspopup="dialog"', 'aria-haspopup="menu" aria-expanded="true"', 'aria-disabled="true"', 'data-disabled']) {
        const scale = await on(`<button class="motion-press" ${attributes}>Open</button>`, async (page) => {
          await page.locator('button').hover();
          await page.mouse.down();
          return styleOf(page, 'button', 'scale');
        });
        expect(scale, attributes).toBe('none');
      }
    });

    it('takes a popup half its slide on the way out, and a paired or a fixed direction all of it', async () => {
      const travel = (attributes: string, classes = '', state = 'data-ending-style') =>
        on(`<div class="motion-presence motion-slide ${classes}" style="transition: none; --motion-slide-distance: 100px" ${attributes} ${state}></div>`, async (page) => {
          const matrix = (await styleOf(page, '.motion-slide', 'transform')).match(/matrix\((.+)\)/)![1]!.split(', ').map(Number);
          return [matrix[4], matrix[5]];
        });
      expect(await travel('data-side="bottom"', '', 'data-starting-style')).toEqual([0, -100]);
      expect(await travel('data-side="bottom"')).toEqual([0, -50]);
      expect(await travel('')).toEqual([0, 50]);
      // Tabs: one panel leaves by the distance the other enters.
      expect(await travel('data-activation-direction="right"')).toEqual([-100, 0]);
      expect(await travel('data-activation-direction="right"', '', 'data-starting-style')).toEqual([100, 0]);
      expect(await travel('', 'motion-slide-from-bottom')).toEqual([0, 100]);
      // An ancestor may set the token.
      expect(
        await on('<section style="--motion-exit-travel: 1"><div class="motion-presence motion-slide" data-side="top" data-ending-style style="transition: none"></div></section>', (page) =>
          styleOf(page, '.motion-slide', 'transform'),
        ),
      ).toBe('matrix(1, 0, 0, 1, 0, 8)');
    });

    it('takes both contents of a navigation menu, and a sheet, all of their slide on the way out', async () => {
      const travel = (classes: string, attributes: string) =>
        on(`<div class="${classes}" style="transition: none" ${attributes}></div>`, async (page) => (await styleOf(page, 'div', 'transform')).match(/matrix\((.+)\)/)![1]!.split(', ').slice(4).map(Number));
      // The content has the side of the popup too, and names its direction by data-motion.
      expect(await travel(navigationContent, 'data-side="bottom" data-motion="to-start" data-ending-style')).toEqual([-208, 0]);
      expect(await travel(navigationContent, 'data-side="bottom" data-motion="from-end" data-starting-style')).toEqual([208, 0]);
      expect(await travel(sheetContent, 'data-side="right" data-starting-style')).toEqual([40, 0]);
      expect(await travel(sheetContent, 'data-side="right" data-ending-style')).toEqual([40, 0]);
    });

    it('closes a fold, and only then takes its links out of the tab order', async () => {
      const body = `<button id="before">Before</button>
        <div class="motion-fold"><div><p style="height: 40px; margin: 0">Text</p><a id="inside" href="#x">Inside</a></div></div>
        <button id="after">After</button>`;
      await on(body, async (page) => {
        const order = async () => {
          await page.locator('#before').focus();
          await page.keyboard.press('Tab');
          return page.evaluate(() => document.activeElement!.id);
        };
        const height = () => page.locator('.motion-fold').evaluate((el) => el.getBoundingClientRect().height);
        const child = '.motion-fold > div';
        expect(await height()).toBe(0);
        expect(await order()).toBe('after');

        await page.locator('.motion-fold').evaluate((el) => el.setAttribute('data-open', ''));
        expect(await styleOf(page, child, 'visibility')).toBe('visible');
        await expect.poll(height).toBeGreaterThan(40);
        expect(await order()).toBe('inside');

        // On close the child stays visible for the time of the fold, 150ms, and no longer.
        const closing = await page.locator('.motion-fold').evaluate((el) => {
          el.removeAttribute('data-open');
          const style = getComputedStyle(el.firstElementChild!);
          return { delay: style.transitionDelay, fold: getComputedStyle(el).transitionDuration, visibility: style.visibility };
        });
        expect(closing).toEqual({ delay: '0.15s', fold: '0.15s', visibility: 'visible' });
        await expect.poll(() => styleOf(page, child, 'visibility')).toBe('hidden');
        expect(await height()).toBe(0);
        expect(await order()).toBe('after');
      });
    });

    it('opens and closes a fold with no travel under reduced motion, and at once with no speed', async () => {
      const fold = (attributes = '') => `<div ${attributes}><div class="motion-fold" data-open><div><p style="height: 40px; margin: 0"></p></div></div></div>`;
      const close = (page: Page) =>
        page.locator('.motion-fold').evaluate((el) => {
          getComputedStyle(el).gridTemplateRows;
          el.removeAttribute('data-open');
          const child = getComputedStyle(el.firstElementChild!);
          return { height: el.getBoundingClientRect().height, visibility: child.visibility, opacity: child.opacity };
        });
      expect(await on(fold(), close, { reduced: true })).toEqual({ height: 0, visibility: 'hidden', opacity: '0' });
      expect(await on(fold('style="--motion-speed: 0"'), close)).toEqual({ height: 0, visibility: 'hidden', opacity: '1' });
    });

    it('collapses solid, and from the opacity that motion-fade gives it', async () => {
      const start = (classes: string, reduced = false) =>
        on(`<div class="motion-collapse ${classes}" style="transition: none; --motion-fade-from: 0.2" data-starting-style>Text</div>`, (page) => styleOf(page, '.motion-collapse', 'opacity'), { reduced });
      expect([await start(''), await start('', true)]).toEqual(['1', '0']);
      expect([await start('motion-fade'), await start('motion-fade', true)]).toEqual(['0.2', '0.2']);
    });

    it('wipes from the reading start, and fades instead under reduced motion', async () => {
      const wipe = (dir: string, attributes: string, reduced = false) =>
        on(`<div dir="${dir}"><div class="motion-wipe" style="transition: none; ${attributes.startsWith('--') ? attributes : ''}" ${attributes.startsWith('--') ? '' : attributes}></div></div>`, async (page) => [
          await styleOf(page, '.motion-wipe', 'clip-path'),
          await styleOf(page, '.motion-wipe', 'opacity'),
        ], { reduced });
      for (const state of ['data-unchecked', 'data-starting-style', 'data-ending-style', 'data-closed', 'data-reveal="pending"']) {
        expect(await wipe('ltr', state), state).toEqual(['inset(0px 100% 0px 0px)', '1']);
        expect(await wipe('rtl', state), state).toEqual(['inset(0px 0px 0px 100%)', '1']);
        expect(await wipe('ltr', state, true), state).toEqual(['inset(0px 100% 0px 0px)', '0']);
      }
      expect(await wipe('ltr', 'data-checked')).toEqual(['inset(0px 0% 0px 0px)', '1']);
      expect(await wipe('ltr', '--motion-wipe-amount: 0.5')).toEqual(['inset(0px 50% 0px 0px)', '1']);
    });

    it('takes away what waits to come into view at once, and prints it whole', async () => {
      const waiting = async (body: string, selector: string, property: string) =>
        on(body, async (page) => {
          const times = await Promise.all(['transition-duration', 'transition-delay'].map((name) => styleOf(page, selector, name)));
          await page.emulateMedia({ media: 'print' });
          return [...times.map((time) => [...new Set(time.split(', '))].join()), parseFloat((await styleOf(page, selector, property)).split(' ').at(-1)!), await styleOf(page, selector, 'opacity')];
        });
      const pending = 'data-reveal="pending" style="--motion-delay: 200ms"';
      expect(await waiting(`<div dir="rtl"><p class="motion-wipe" ${pending}></p></div>`, 'p', 'clip-path')).toEqual(['0s', '0s', 0, '1']);
      const path = `<svg><path class="motion-draw" pathLength="1" d="M0 5h100" ${pending}/></svg>`;
      expect(await waiting(path, 'path', 'stroke-dashoffset')).toEqual(['0s', '0s', 0, '1']);
    });

    it('draws a path from nothing to all of it', async () => {
      const path = (attributes = '', reduced = false) =>
        on(
          `<svg viewBox="0 0 100 10"><path class="motion-draw" pathLength="1" d="M0 5h100" stroke="black" ${attributes}/></svg>`,
          async (page) => ({
            rest: [parseFloat(await styleOf(page, 'path', 'stroke-dashoffset')), await styleOf(page, 'path', 'opacity')],
            drawing: parseFloat(await midway(page, 'path', "el.removeAttribute('data-reveal')", 'stroke-dashoffset')),
          }),
          { reduced },
        );
      const pending = await path('data-reveal="pending"');
      expect(pending.rest).toEqual([1, '0']);
      expect(pending.drawing).toBeGreaterThan(0);
      expect(pending.drawing).toBeLessThan(1);
      expect((await path('data-reveal="pending"', true)).drawing).toBe(0);
      expect((await path()).rest).toEqual([0, '1']);
      expect((await path('style="--motion-draw-amount: 0.25"')).rest[0]).toBe(0.75);
    });

    it('hides a pending reveal by opacity and translate alone, and never on paper or where there is no motion', async () => {
      const reveal = (around = '', { state = 'data-reveal="pending"', reduced = false, print = false } = {}) =>
        on(
          `<div ${around}><p class="motion-reveal" ${state}>Text</p></div>`,
          async (page) => {
            if (print) await page.emulateMedia({ media: 'print' });
            return Promise.all(['opacity', 'translate', 'transform', 'filter', 'visibility'].map((property) => styleOf(page, 'p', property)));
          },
          { reduced },
        );
      const shown = ['1', 'none', 'none', 'none', 'visible'];
      const still = (values: string[]) => [values[0], values[1]!.replace(/^0px( 0px)?$/, 'none'), ...values.slice(2)];
      expect(await reveal()).toEqual(['0', '0px 16px', 'none', 'none', 'visible']);
      expect(still(await reveal('', { reduced: true }))).toEqual(['0', 'none', 'none', 'none', 'visible']);
      expect(await reveal('', { state: '' })).toEqual(shown);
      expect(await reveal('', { state: 'data-reveal="shown"' })).toEqual(shown);
      expect(await reveal('', { print: true })).toEqual(shown);
      expect(still(await reveal('data-motion="none"'))).toEqual(shown);
      expect(still(await reveal('style="--motion-speed: 0"'))).toEqual(shown);
      expect((await reveal('data-motion="none" id="outer"><div data-motion="default"')).slice(0, 2)).toEqual(['0', '0px 16px']);
    });

    it('swaps two states in one cell, and hides the one that is out from everyone', async () => {
      const swap = (states: string, reduced = false) =>
        on(`<span class="motion-swap">${states}</span>`, (page) =>
          page.evaluate(() =>
            [...document.querySelectorAll('.motion-swap > *')].map((el) => {
              const style = getComputedStyle(el);
              const { x, y } = el.getBoundingClientRect();
              return { visibility: style.visibility, opacity: style.opacity, scale: style.scale, filter: style.filter, area: style.gridArea, center: [Math.round(x + el.getBoundingClientRect().width / 2), Math.round(y)] };
            }),
          ), { reduced });
      const shown = { visibility: 'visible', opacity: '1', scale: 'none', filter: 'none' };
      const out_ = { visibility: 'hidden', opacity: '0', scale: '0.96', filter: 'blur(2px)' };
      for (const marker of ['data-swap="out"', 'inert', 'class="motion-swap-out"']) {
        const [a, b] = await swap(`<span>Copy</span><span ${marker}>Copied to clipboard</span>`);
        expect(a, marker).toMatchObject(shown);
        expect(b, marker).toMatchObject(out_);
        expect(a!.area).toBe(b!.area);
        expect(a!.center[0]).toBe(b!.center[0]);
      }
      expect((await swap('<span>Copy</span><span inert>Copied</span>', true))[1]).toMatchObject({ opacity: '0', scale: '1', filter: 'blur(0px)' });
      // The state that goes out stays visible until it has faded.
      const body = '<span class="motion-swap" style="--motion-duration: 1s"><b id="a">A</b><b inert>B</b></span>';
      await on(body, async (page) => {
        expect(await styleOf(page, '#a', 'transition-duration')).toBe('1s, 1s, 1s, 1s');
        expect(await midway(page, '#a', 'el.inert = true', 'visibility')).toBe('visible');
      });
    });

    it('shakes from where the element is, by a distance of the level, and not under reduced motion', async () => {
      const furthest = (around: string, reduced = false) =>
        on(`<div ${around}><div class="motion-shake" style="translate: 100px"></div></div>`, (page) =>
          page.evaluate(() => {
            const el = document.querySelector('.motion-shake')!;
            const xs = [];
            for (const running of el.getAnimations()) {
              running.pause();
              for (const part of [0, 0.2, 0.4, 0.6, 0.8]) {
                running.currentTime = part * (running.effect!.getComputedTiming().duration as number);
                xs.push(parseFloat(getComputedStyle(el).translate));
              }
            }
            return xs;
          }), { reduced });
      expect(await furthest('')).toEqual([100, 96, 104, 96, 104]);
      expect(await furthest('data-motion="expressive"')).toEqual([100, 94, 106, 94, 106]);
      expect(new Set(await furthest('', true))).toEqual(new Set([100]));
    });

    it('pops by scale and leaves the transform alone', async () => {
      const start = (reduced = false) =>
        on('<div class="motion-pop" style="transform: rotate(0deg)"></div>', (page) =>
          page.evaluate(() => {
            const el = document.querySelector('.motion-pop')!;
            const [running] = el.getAnimations();
            running!.pause();
            running!.currentTime = 0;
            return [parseFloat(getComputedStyle(el).scale), getComputedStyle(el).transform];
          }), { reduced });
      expect(await start()).toEqual([0.8, 'matrix(1, 0, 0, 1, 0, 0)']);
      expect((await start(true))[0]).toBe(1);
    });

    it.each([0, 0.25])('starts a grow from %s at nothing at level expressive, and never mirrored', async (from) => {
      // The level makes a movement 1.5 times as large, which would take these scales below 0.
      const body = `
        <div data-motion="expressive" style="--motion-duration: 1s">
          <i data-starting-style class="motion-presence motion-zoom" style="--motion-zoom-from: ${from}; transition: none"></i>
          <i class="motion-enter motion-zoom" style="--motion-zoom-from: ${from}"></i>
          <i class="motion-pop" style="--motion-pop-from: ${from}"></i>
          <i class="motion-swap-out" style="--motion-swap-scale: ${from}"></i>
        </div>`;
      const scales = await on(body, (page) =>
        page.evaluate(() =>
          [...document.querySelectorAll('i')].map((el) => {
            for (const running of el.getAnimations()) {
              running.pause();
              running.currentTime = 0;
            }
            const { transform, scale } = getComputedStyle(el);
            return transform === 'none' ? parseFloat(scale) : new DOMMatrix(transform).a;
          }),
        ),
      );
      expect(scales).toEqual([0, 0, 0, 0]);
    });

    it.each(loops)('runs %s, and stops it where an ancestor sets a speed of 0 inline', async (name) => {
      const property = { 'motion-pulse': 'opacity', 'motion-spin': 'rotate', 'motion-marquee': 'translate' }[name]!;
      const rest = { 'motion-pulse': '1', 'motion-spin': 'none', 'motion-marquee': 'none' }[name]!;
      const samples = (around = '', reduced = false, attributes = '') =>
        on(`<div ${around}><div class="${name}" ${attributes} style="width: 200px; --motion-duration: 200ms"></div></div>`, async (page) => {
          const values = new Set<string>();
          for (let i = 0; i < 4; i++) {
            values.add(await styleOf(page, `.${name}`, property));
            await page.waitForTimeout(37);
          }
          return values;
        }, { reduced });
      expect((await samples()).size).toBeGreaterThan(1);
      expect(await samples('style="--motion-speed: 0"')).toEqual(new Set([rest]));
      expect(await samples('data-motion="none"')).toEqual(new Set([rest]));
      // A spinner says that work goes on. It is the one loop that reduced motion leaves.
      const reduced = await samples('', true);
      if (name === 'motion-spin') expect(reduced.size).toBeGreaterThan(1);
      else expect(reduced).toEqual(new Set([rest]));
      const paused = await samples('', false, 'data-paused');
      expect(paused.size).toBe(1);
    });

    it('moves a marquee by half its track, against the reading direction or upward', async () => {
      const end = (attributes: string) =>
        on(`<div class="motion-marquee" style="width: 200px; height: 100px" ${attributes}></div>`, (page) =>
          page.evaluate(() => {
            const el = document.querySelector('.motion-marquee')!;
            const [running] = el.getAnimations();
            running!.pause();
            const { duration } = running!.effect!.getComputedTiming();
            running!.currentTime = (duration as number) / 2;
            return [duration, getComputedStyle(el).translate];
          }));
      expect(await end('')).toEqual([30_000, '-25%']);
      expect(await end('dir="rtl"')).toEqual([30_000, '25%']);
      expect(await end('data-orientation="vertical"')).toEqual([30_000, '0px -25%']);
      expect(await end('dir="rtl" data-orientation="vertical"')).toEqual([30_000, '0px -25%']);
    });

    it('rolls a column of digits to the one it names', async () => {
      const digits = Array.from({ length: 10 }, (_, i) => `<span style="display: block; height: 20px">${i}</span>`).join('');
      await on(`<div id="window" style="height: 20px; overflow: hidden"><div class="motion-roll" style="--motion-roll-index: 7" data-instant>${digits}</div></div>`, async (page) => {
        expect(await page.evaluate(() => document.querySelectorAll('span')[7]!.getBoundingClientRect().top - document.getElementById('window')!.getBoundingClientRect().top)).toBe(0);
        const between = await midway(page, '.motion-roll', "el.removeAttribute('data-instant'); getComputedStyle(el).translate; el.style.setProperty('--motion-roll-index', '2')", 'translate');
        expect(parseFloat(between.split(' ')[1]!)).toBeGreaterThan(-70);
        expect(parseFloat(between.split(' ')[1]!)).toBeLessThan(-20);
      });
    });

    it('follows a pointer at once, and settles when it is let go', async () => {
      const follow = (attributes: string) =>
        on(`<div class="motion-follow" ${attributes}></div>`, (page) => midway(page, '.motion-follow', "el.style.setProperty('--motion-x', '100px'); el.style.setProperty('--motion-rotate', '10deg')", 'translate'));
      expect(await follow('data-dragging')).toBe('100px');
      expect(await follow('data-settling')).toBe('100px');
      expect(parseFloat(await follow(''))).toBeLessThan(100);
      expect(
        await on('<div class="motion-follow" style="--motion-x: 100px"><div id="inner" class="motion-follow"></div></div>', (page) => styleOf(page, '#inner', 'translate')),
      ).toBe('0px');
    });

    it('presses what it follows with, on one element', async () => {
      const times = (attributes = '') =>
        on(`<button class="motion-follow motion-press" ${attributes}></button>`, async (page) => {
          const properties = (await styleOf(page, 'button', 'transition-property')).split(', ');
          const durations = seconds(await styleOf(page, 'button', 'transition-duration'));
          return ['translate', 'rotate', 'scale', 'width'].map((property) => durations[properties.indexOf(property)]);
        });
      expect(await times()).toEqual([0.324, 0.324, 0.324, 0.324]);
      expect(await times('data-dragging')).toEqual([0, 0, 0.324, 0]);
    });

    describe('staggers', () => {
      const delays = (body: string, css = out, reduced = false) =>
        on(body, (page) => page.evaluate(() => [...document.querySelectorAll('li, i')].map((el) => {
          const style = getComputedStyle(el);
          return style.animationName === 'none' ? style.transitionDelay.split(', ')[0] : style.animationDelay.split(', ')[0];
        })), { css, reduced });
      const list = (classes: string, index?: (i: number) => number) =>
        `<ul class="motion-stagger">${Array.from({ length: 3 }, (_, i) => `<li class="${classes}" ${index ? `style="--motion-index: ${index(i)}"` : ''}></li>`).join('')}</ul>`;
      /** The stylesheet as a browser reads it that does not know sibling-index(). */
      const older = () => out.replaceAll('sibling-index()', 'sibling-rank()');

      it.each(['motion-enter', 'motion-presence', 'motion-reveal', 'motion-pop'])('%s by the place among the siblings, or by the index the markup writes', async (name) => {
        expect(await delays(list(name))).toEqual(['0s', '0.03s', '0.06s']);
        expect(await delays(list(name, (i) => 2 - i))).toEqual(['0.06s', '0.03s', '0s']);
        expect(await delays(list(name, (i) => i * 50))).toEqual(['0s', '0.3s', '0.3s']);
      });

      it.each(['motion-enter', 'motion-presence', 'motion-reveal', 'motion-pop'])('%s without sibling-index() by the index alone, and keeps its motion when there is none', async (name) => {
        expect(older()).toContain('@supports (z-index: sibling-rank())');
        expect(await delays(list(name, (i) => i), older())).toEqual(['0s', '0.03s', '0.06s']);
        expect(await delays(list(name), older())).toEqual(['0s', '0s', '0s']);
        const runs = await on(list(name), (page) => styleOf(page, 'li', name === 'motion-enter' || name === 'motion-pop' ? 'animation-name' : 'transition-property'), { css: older() });
        expect(runs).toContain({ 'motion-enter': 'motion-enter-fade', 'motion-presence': 'opacity', 'motion-reveal': 'opacity', 'motion-pop': 'motion-pop' }[name]);
      });

      it('a piece that is no child of the row, by its index, and nothing under reduced motion', async () => {
        const letters = '<p><b><i class="motion-reveal" style="--motion-index: 0"></i><i class="motion-reveal" style="--motion-index: 4"></i></b></p>';
        expect(await delays(letters)).toEqual(['0s', '0.12s']);
        expect(await delays(letters, out, true)).toEqual(['0s', '0s']);
      });

      it.each([...drivers, 'motion-wipe', 'motion-draw', 'motion-reveal', 'motion-roll'])('%s at once under data-instant, with no wait', async (name) => {
        const times = (attributes: string) =>
          on(`<div class="${name}" style="--motion-index: 4" ${attributes}></div>`, async (page) =>
            Promise.all(['duration', 'delay'].map(async (what) => Math.max(...seconds(await styleOf(page, 'div', `transition-${what}`))))));
        expect((await times(''))[1]).toBe(0.12);
        expect(await times('data-instant')).toEqual([0, 0]);
      });

      it('by the delay the markup writes, in place of the one of the row, at the speed of the level', async () => {
        const row = (speed: number) =>
          `<ul class="motion-stagger" style="--motion-speed: ${speed}"><li class="motion-presence"></li><li class="motion-presence" style="--motion-delay: 200ms"></li><li class="motion-presence"></li></ul>`;
        expect(await delays(row(1))).toEqual(['0s', '0.2s', '0.06s']);
        expect(await delays(row(0.5))).toEqual(['0s', '0.1s', '0.03s']);
        expect(await delays(row(0))).toEqual(['0s', '0s', '0s']);
      });
    });

    it('covers every utility in one of the tests above', () => {
      const tested: readonly MotionUtility[] = [
        'motion-morph', 'motion-fold', 'motion-wipe', 'motion-draw', 'motion-reveal', 'motion-swap', 'motion-swap-out',
        'motion-shake', 'motion-pop', 'motion-pulse', 'motion-spin', 'motion-marquee', 'motion-roll', 'motion-follow',
      ];
      expect(utilities.slice(utilities.indexOf('motion-leave') + 1)).toEqual(tested);
    });
  });

  it('hides the scrollbar of a scroller with no-scrollbar, as the shadcn package does', () => {
    const body = ruleBody(out, '.no-scrollbar').replace(/\s+/g, ' ');
    expect(body).toContain('-ms-overflow-style: none;');
    expect(body).toContain('scrollbar-width: none;');
    expect(body).toContain('&::-webkit-scrollbar { display: none; }');
  });

  it('maps tokens into Tailwind ease and duration utilities', () => {
    expect(ruleBody(out, '.ease-motion-standard')).toContain('transition-timing-function: var(--motion-ease-standard)');
    expect(ruleBody(out, '.ease-motion-spring-bouncy')).toContain('var(--motion-ease-spring-bouncy)');
    expect(ruleBody(out, '.duration-motion-fast')).toContain('calc(var(--motion-duration-fast) * var(--motion-speed))');
    expect(ruleBody(out, '.transition-colors')).toContain('var(--motion-duration-effects)');
  });
});

describe('levels', () => {
  it.each(Object.keys(motionLevels) as MotionLevel[])('compiles %s to the variables motionLevelVars returns', (level) => {
    const body = ruleBody(compileMotion(), `[data-motion="${level}"]`);
    for (const [name, value] of Object.entries(motionLevelVars(level))) expect(body).toContain(`${name}: ${value};`);
  });

  it('makes none instant and expressive springier and larger than default', () => {
    expect(motionLevelVars('none')['--motion-speed']).toBe('0');
    expect(motionLevelVars('expressive')['--motion-ease-spatial']).toBe('var(--motion-ease-spring-bouncy)');
    expect(Number(motionLevelVars('expressive')['--motion-intensity'])).toBeGreaterThan(1);
  });

  it('turns movement off under reduced motion and back on for the full opt-out', () => {
    const css = compileMotion();
    expect(ruleBody(ruleBody(css, '@media (prefers-reduced-motion: reduce)'), ':root')).toContain('--motion-movement: 0;');
    expect(ruleBody(css, '[data-motion="reduced"]')).toContain('--motion-movement: 0;');
    expect(ruleBody(css, '[data-motion="full"]')).toContain('--motion-movement: 1;');
  });
});

describe('compileMotion tokens', () => {
  it('renders custom token values', () => {
    const css = compileMotion({
      ...defaultMotionTokens,
      duration: { ...defaultMotionTokens.duration, fast: 120 },
      distance: { ...defaultMotionTokens.distance, md: 10 },
    });
    expect(css).toContain('--motion-duration-fast: 120ms;');
    expect(css).toContain('--motion-distance-md: 10px;');
  });

  it('rejects a spring that can never settle', () => {
    expect(() =>
      compileMotion({ ...defaultMotionTokens, spring: { ...defaultMotionTokens.spring, bouncy: { duration: 0.4, bounce: 1 } } }),
    ).toThrow(RangeError);
  });
});

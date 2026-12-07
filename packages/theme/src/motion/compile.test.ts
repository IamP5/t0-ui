import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { chromium } from '@playwright/test';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { scrollFadeSizeUtilities, scrollFadeUtilities } from './compile';
import { compileMotion, defaultMotionTokens, motionLevelVars, motionLevels, motionUtilities, type MotionLevel } from './index';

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

describe('motion.css compiled by Tailwind', () => {
  let dir: string;
  let out: string;
  let upstream: string;

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 't0-motion-'));
    const probe = [...utilities, 'animate-caret-blink', 'shimmer', ...fades, ...fadeSizes, 'scroll-fade-none', 'no-scrollbar', 'ease-motion-standard', 'ease-motion-spring-bouncy', 'duration-motion-fast', 'transition-colors'];
    writeFileSync(join(dir, 'probe.html'), `<div class="${probe.join(' ')}"></div>`);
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
    const selector = name === 'motion-stagger' ? '.motion-stagger > *' : `.${name}`;
    expect(ruleBody(out, selector)).not.toBe('');
  });

  it.each(utilities)('lets each per-instance variable of %s reach its rule', (name) => {
    const selector = name === 'motion-stagger' ? '.motion-stagger > *' : `.${name}`;
    for (const knob of motionUtilities[name as keyof typeof motionUtilities].knobs) {
      expect(ruleBody(out, selector)).toContain(`var(${knob}`);
    }
  });

  it('scales every driver duration with --motion-speed', () => {
    for (const name of ['motion-presence', 'motion-effects', 'motion-press', 'motion-collapse', 'motion-indicator']) {
      const durations = ruleBody(out, `.${name}`).match(/transition-duration: ([^;]+);/)![1]!;
      for (const d of durations.split(/,\s(?![^()]*\))/)) expect(d).toContain('var(--motion-speed)');
    }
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

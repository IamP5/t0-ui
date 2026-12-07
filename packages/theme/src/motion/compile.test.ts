import { execFileSync } from 'node:child_process';
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { compileMotion, defaultMotionTokens, motionLevelVars, motionLevels, motionUtilities, type MotionLevel } from './index';

const repo = resolve(dirname(fileURLToPath(import.meta.url)), '../../../..');
const utilities = Object.keys(motionUtilities);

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

  beforeAll(() => {
    dir = mkdtempSync(join(tmpdir(), 't0-motion-'));
    const probe = [...utilities, 'animate-caret-blink', 'shimmer', 'scroll-fade-x', 'scroll-fade-y', 'no-scrollbar', 'ease-motion-standard', 'ease-motion-spring-bouncy', 'duration-motion-fast', 'transition-colors'];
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
    execFileSync('pnpm', ['exec', 'tailwindcss', '-i', join(dir, 'input.css'), '-o', join(dir, 'out.css')], {
      cwd: repo,
      stdio: 'pipe',
    });
    out = readFileSync(join(dir, 'out.css'), 'utf8');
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
    expect(body).toMatch(/mask-image: var\(--scroll-fade-mask, var\(--_motion-scroll-fade-(inline|block)\)\)/);
    expect(body).toContain(`animation: scroll-fade-reveal-${start} 1ms ease-in-out, scroll-fade-reveal-${end} 1ms ease-in-out`);
    expect(body).toContain(`animation-timeline: scroll(self ${axis}), scroll(self ${axis})`);
    expect(ruleBody(out, `@keyframes scroll-fade-reveal-${start}`).replace(/\s+/g, ' ')).toContain(`from { --_motion-scroll-fade-${start}: 0px; }`);
    expect(ruleBody(out, `@keyframes scroll-fade-reveal-${end}`).replace(/\s+/g, ' ')).toContain(`to { --_motion-scroll-fade-${end}: 0px; }`);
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

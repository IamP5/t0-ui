import { Component, Directive, PLATFORM_ID, provideZonelessChangeDetection, viewChild } from '@angular/core';
import { TestBed } from '@angular/core/testing';

import { MOTION_CHANGE, injectMotion, motionOf, supports, type MotionFeature } from './motion-policy';

// What motion.css sets, without its layers: jsdom reads neither `@layer` nor `@property`.
const STYLES = `
  :root { --motion-speed: 1; --motion-intensity: 1; --motion-movement: 1; }
  [data-motion="none"] { --motion-speed: 0; --motion-intensity: 0; }
  [data-motion="subtle"] { --motion-speed: 0.8; --motion-intensity: 0.5; }
  [data-motion="default"] { --motion-speed: 1; --motion-intensity: 1; }
  [data-motion="expressive"] { --motion-speed: 1.1; --motion-intensity: 1.5; }
  [data-motion="reduced"] { --motion-movement: 0; }
`;

const SERVER = { mode: 'instant', speed: 0, intensity: 0, movement: 0 };
const root = document.documentElement;

@Directive({ selector: '[probe]' })
class Probe {
  readonly motion = injectMotion();
}

@Component({ imports: [Probe], template: '<div data-motion="subtle"><ng-container probe /></div>' })
class ContainerHost {
  readonly probe = viewChild.required(Probe);
}

@Component({ imports: [Probe], template: '<div [attr.data-motion]="level"><p probe></p></div>' })
class Host {
  level: string | null = null;
  readonly probe = viewChild.required(Probe);
}

function render(level: string | null = null) {
  const fixture = TestBed.createComponent(Host);
  fixture.componentInstance.level = level;
  document.body.append(fixture.nativeElement);
  fixture.autoDetectChanges();
  const { motion } = fixture.componentInstance.probe();
  return { fixture, motion, element: fixture.nativeElement.querySelector('p') as Element };
}

function stubReducedMotion() {
  const target = new EventTarget();
  const queries: string[] = [];
  vi.stubGlobal('matchMedia', (query: string) => {
    queries.push(query);
    return { addEventListener: target.addEventListener.bind(target), removeEventListener: target.removeEventListener.bind(target) };
  });
  return { queries, change: () => target.dispatchEvent(new Event('change')) };
}

let sheet: HTMLStyleElement;
beforeEach(() => {
  sheet = Object.assign(document.createElement('style'), { textContent: STYLES });
  document.head.append(sheet);
});
afterEach(() => {
  vi.unstubAllGlobals();
  sheet.remove();
  root.removeAttribute('data-motion');
  root.removeAttribute('style');
  document.body.replaceChildren();
});

describe('motionOf', () => {
  const inside = (attributes: string) => {
    document.body.innerHTML = `<div ${attributes}><p></p></div>`;
    return document.querySelector('p')!;
  };

  it.each([
    ['', { mode: 'full', speed: 1, intensity: 1, movement: 1 }],
    ['data-motion="none"', { mode: 'instant', speed: 0, intensity: 0, movement: 1 }],
    ['data-motion="subtle"', { mode: 'full', speed: 0.8, intensity: 0.5, movement: 1 }],
    ['data-motion="default"', { mode: 'full', speed: 1, intensity: 1, movement: 1 }],
    ['data-motion="expressive"', { mode: 'full', speed: 1.1, intensity: 1.5, movement: 1 }],
    ['data-motion="reduced"', { mode: 'still', speed: 1, intensity: 1, movement: 0 }],
    ['style="--motion-speed: 0"', { mode: 'instant', speed: 0, intensity: 1, movement: 1 }],
  ])('reads a parent with %s', (attributes, expected) => {
    expect(motionOf(inside(attributes))).toEqual(expected);
  });

  it('is instant and not still where both apply, since a change without time needs no fade', () => {
    expect(motionOf(inside('data-motion="reduced" style="--motion-speed: 0"')).mode).toBe('instant');
  });

  it('reads the style again on each call', () => {
    const element = inside('data-motion="subtle"');
    expect(motionOf(element).speed).toBe(0.8);
    element.parentElement!.setAttribute('data-motion', 'none');
    expect(motionOf(element).mode).toBe('instant');
  });

  it('counts a variable that nothing sets as 1', () => {
    sheet.remove();
    expect(motionOf(inside(''))).toEqual({ mode: 'full', speed: 1, intensity: 1, movement: 1 });
  });

  it('gives an element outside the document the settings of the root', () => {
    root.setAttribute('data-motion', 'none');
    expect(motionOf(document.createElement('p')).mode).toBe('instant');
  });

  it('gives the host of an <ng-container>, which is a comment, the settings of its parent', () => {
    const parent = inside('data-motion="subtle"');
    const comment = parent.appendChild(document.createComment('ng-container')) as unknown as Element;
    expect(motionOf(comment).speed).toBe(0.8);
    comment.remove();
    root.setAttribute('data-motion', 'none');
    expect(motionOf(comment).mode).toBe('instant');
  });

  it('is instant in a document with no window, as on a server', () => {
    const element = new DOMParser().parseFromString('<p></p>', 'text/html').querySelector('p')!;
    expect(motionOf(element)).toEqual(SERVER);
  });
});

describe('injectMotion', () => {
  beforeEach(() => TestBed.configureTestingModule({ providers: [provideZonelessChangeDetection()] }));

  it('holds the settings of the host after the first render, its parents included', async () => {
    const { fixture, motion } = render('subtle');
    await fixture.whenStable();
    expect(motion()).toEqual({ mode: 'full', speed: 0.8, intensity: 0.5, movement: 1 });
  });

  it('holds the settings of the parent for a directive on an <ng-container>', async () => {
    const fixture = TestBed.createComponent(ContainerHost);
    document.body.append(fixture.nativeElement);
    fixture.autoDetectChanges();
    await fixture.whenStable();
    expect(fixture.componentInstance.probe().motion().speed).toBe(0.8);
  });

  it('follows the level and the inline speed of the root on the event, and not before', async () => {
    const { fixture, motion } = render();
    await fixture.whenStable();
    root.setAttribute('data-motion', 'expressive');
    expect(motion().speed).toBe(1);
    root.dispatchEvent(new Event(MOTION_CHANGE));
    expect(motion()).toEqual({ mode: 'full', speed: 1.1, intensity: 1.5, movement: 1 });

    root.style.setProperty('--motion-speed', '0');
    root.dispatchEvent(new Event('t0-motion-change'));
    expect(motion().mode).toBe('instant');
  });

  it('hears an event that bubbles up from a container', async () => {
    const { fixture, motion, element } = render();
    await fixture.whenStable();
    element.parentElement!.setAttribute('data-motion', 'reduced');
    element.parentElement!.dispatchEvent(new Event(MOTION_CHANGE, { bubbles: true }));
    expect(motion().mode).toBe('still');
  });

  it('follows the reduced motion setting of the system', async () => {
    const system = stubReducedMotion();
    const { fixture, motion } = render();
    await fixture.whenStable();
    expect(system.queries).toEqual(['(prefers-reduced-motion: reduce)']);
    // What the media query of motion.css does when the setting turns on.
    root.style.setProperty('--motion-movement', '0');
    system.change();
    expect(motion().mode).toBe('still');
    root.style.setProperty('--motion-movement', '1');
    system.change();
    expect(motion().mode).toBe('full');
  });

  it('keeps the same value when an event changes nothing', async () => {
    const { fixture, motion } = render();
    await fixture.whenStable();
    const before = motion();
    root.dispatchEvent(new Event(MOTION_CHANGE));
    expect(motion()).toBe(before);
  });

  it('stops listening once its host is destroyed', async () => {
    const system = stubReducedMotion();
    const { fixture, motion } = render();
    await fixture.whenStable();
    fixture.destroy();
    root.setAttribute('data-motion', 'none');
    root.dispatchEvent(new Event(MOTION_CHANGE));
    system.change();
    expect(motion().mode).toBe('full');
  });

  it('works without matchMedia and requestAnimationFrame', () => {
    vi.stubGlobal('matchMedia', undefined);
    vi.stubGlobal('requestAnimationFrame', undefined);
    const { motion } = render('none');
    TestBed.tick();
    expect(motion().mode).toBe('instant');
  });

  it('is instant on the server, where it reads no style and adds no listener', () => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    const system = stubReducedMotion();
    const read = vi.spyOn(window, 'getComputedStyle');
    const listen = vi.spyOn(root, 'addEventListener');
    const { motion } = render();
    root.dispatchEvent(new Event(MOTION_CHANGE));
    expect(motion()).toEqual(SERVER);
    expect(read).not.toHaveBeenCalled();
    expect(listen.mock.calls.filter(([type]) => type === MOTION_CHANGE)).toEqual([]);
    expect(system.queries).toEqual([]);
    read.mockRestore();
    listen.mockRestore();
  });
});

describe('supports', () => {
  it.each<[MotionFeature, string, string]>([
    ['linear', 'transition-timing-function', 'linear(0, 1)'],
    ['sibling-index', 'z-index', 'sibling-index()'],
    ['interpolate-size', 'interpolate-size', 'allow-keywords'],
    ['scroll-timeline', 'animation-timeline', 'scroll()'],
  ])('asks the browser for %s on every call', (feature, property, value) => {
    let answer = true;
    const asked: unknown[] = [];
    vi.stubGlobal('CSS', { supports: (...args: unknown[]) => (asked.push(args), answer) });
    expect(supports(feature)).toBe(true);
    answer = false;
    expect(supports(feature)).toBe(false);
    expect(asked).toEqual([[property, value], [property, value]]);
  });

  it('looks for startViewTransition', () => {
    expect(supports('view-transition')).toBe(false);
    Object.assign(document, { startViewTransition: () => {} });
    expect(supports('view-transition')).toBe(true);
    Reflect.deleteProperty(document, 'startViewTransition');
  });

  it('is false where there is no CSS.supports, as on a server', () => {
    vi.stubGlobal('CSS', undefined);
    expect(supports('linear')).toBe(false);
    vi.stubGlobal('CSS', {});
    expect(supports('linear')).toBe(false);
  });
});

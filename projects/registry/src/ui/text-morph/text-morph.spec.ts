import { PLATFORM_ID } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import { createAgent } from '@ui-sdk/angular/agent';
import { TextMorph } from './text-morph';

const imports = [TextMorph];
const agent = createAgent();
const template = '<h2 t0TextMorph [text]="text"></h2>';
const heading = () => screen.getByRole('heading');
const layer = () => heading().querySelector<HTMLElement>('[aria-hidden="true"]')!;
const letters = () => [...layer().children].map((letter) => letter.textContent.trim());

/** An `Element.animate` whose animations end when the test says so. jsdom has none, and no layout either. */
function stubMotion() {
  const running: { target: Element; frames: PropertyIndexedKeyframes; timing: KeyframeAnimationOptions; onfinish?: () => void; cancel: () => void; effect: object; startTime: number | null }[] = [];
  let progress: number | null = 0;
  const animate = function (this: Element, frames: PropertyIndexedKeyframes, timing: KeyframeAnimationOptions) {
    const animation = { target: this, frames, timing, cancel: () => running.splice(running.indexOf(animation), 1), effect: { getComputedTiming: () => ({ progress }) }, startTime: null };
    running.push(animation);
    return animation;
  };
  Object.assign(Element.prototype, { animate, getAnimations: () => [] });
  Object.assign(Range.prototype, { getBoundingClientRect: () => new DOMRect(0, 0, 10, 10) });
  Object.assign(document, { timeline: { currentTime: 5 } });
  return {
    running,
    at: (value: number) => (progress = value),
    finish: () => running.splice(0).forEach((animation) => animation.onfinish?.()),
  };
}

afterEach(() => {
  Reflect.deleteProperty(Element.prototype, 'animate');
  Reflect.deleteProperty(Element.prototype, 'getAnimations');
  Reflect.deleteProperty(Range.prototype, 'getBoundingClientRect');
  Reflect.deleteProperty(document, 'timeline');
  document.documentElement.removeAttribute('style');
});

describe('TextMorph', () => {
  it('draws the text once, and nothing over it', async () => {
    await render(template, { imports, componentProperties: { text: 'Follow' } });
    expect(heading()).toHaveAccessibleName('Follow');
    expect(heading().textContent).toBe('Follow');
  });

  it('draws the letters of both texts while it changes, and has the new name at once', async () => {
    const motion = stubMotion();
    const { rerender, fixture } = await render(template, { imports, componentProperties: { text: 'Publish' } });
    expect(motion.running).toHaveLength(0);
    await rerender({ componentProperties: { text: 'Published' } });
    await fixture.whenStable();
    expect(heading()).toHaveAccessibleName('Published');
    expect(layer().previousElementSibling).toHaveAttribute('data-morphing');
    expect(letters().join('')).toBe('Published');
    expect(motion.running.map(({ target, frames }) => [target.textContent.trim(), frames['opacity']])).toEqual([['e', [0, 1]], ['d', [0, 1]]]);
    motion.finish();
    expect(letters()).toEqual([]);
    expect(layer().previousElementSibling).not.toHaveAttribute('data-morphing');
  });

  it('pairs letters in their order: Disconnect gets a new c, and Connect loses its C', async () => {
    const motion = stubMotion();
    const { rerender, fixture } = await render(template, { imports, componentProperties: { text: 'Connect' } });
    await rerender({ componentProperties: { text: 'Disconnect' } });
    await fixture.whenStable();
    expect(motion.running.map(({ target, frames }) => `${target.textContent.trim()}${String(frames['opacity'])}`)).toEqual(['C1,0', 'D0,1', 'i0,1', 's0,1', 'c0,1']);
  });

  it('turns a letter back that still leaves, from the opacity it has', async () => {
    const motion = stubMotion();
    const { rerender, fixture } = await render(template, { imports, componentProperties: { text: 'Following' } });
    await rerender({ componentProperties: { text: 'Follow' } });
    await fixture.whenStable();
    expect(letters()).toHaveLength(9);
    motion.at(0.25);
    await rerender({ componentProperties: { text: 'Following' } });
    await fixture.whenStable();
    expect(letters()).toHaveLength(9);
    expect(motion.running.map(({ target, frames, startTime }) => [target.textContent.trim(), frames['opacity'], startTime])).toEqual(['i', 'n', 'g'].map((letter) => [letter, [0.75, 1], 5]));
  });

  it('keeps a word whole whose letters join, and an emoji of several parts', async () => {
    stubMotion();
    const { rerender, fixture } = await render(template, { imports, componentProperties: { text: 'حفظ 👩‍👩‍👧 é' } });
    await rerender({ componentProperties: { text: '' } });
    await fixture.whenStable();
    expect(letters()).toEqual(['حفظ', '👩‍👩‍👧', 'é']);
  });

  it('changes at once at speed 0', async () => {
    const motion = stubMotion();
    document.documentElement.style.setProperty('--motion-speed', '0');
    const { rerender, fixture } = await render(template, { imports, componentProperties: { text: 'Follow' } });
    await rerender({ componentProperties: { text: 'Following' } });
    await fixture.whenStable();
    expect([heading().textContent, motion.running.length]).toEqual(['Following', 0]);
  });

  it('changes at once in a browser that cannot animate from a script', async () => {
    const { rerender, fixture } = await render(template, { imports, componentProperties: { text: 'Follow' } });
    await rerender({ componentProperties: { text: 'Following' } });
    await fixture.whenStable();
    expect(heading().textContent).toBe('Following');
    expect(layer().previousElementSibling).not.toHaveAttribute('data-morphing');
  });

  it('takes the classes of the app', async () => {
    await render('<h2 t0TextMorph text="Follow" class="block text-3xl"></h2>', { imports });
    expect(heading()).toHaveClass('block', 'text-3xl');
    expect(heading()).not.toHaveClass('inline-block');
  });

  it('draws the text on the server, with no size of its own', async () => {
    const { container } = await render(template, { imports, componentProperties: { text: 'Follow' }, providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    expect(heading().textContent).toBe('Follow');
    expect(container.querySelectorAll('[style]')).toHaveLength(0);
  });

  it('is text to an agent, and no control', async () => {
    await render(template, { imports, componentProperties: { text: 'Follow' } });
    expect(agent.snapshot().filter((entry) => !entry.offPage)).toEqual([]);
  });
});

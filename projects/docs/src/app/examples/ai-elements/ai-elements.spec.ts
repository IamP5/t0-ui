// The AI Elements demos, as a reader uses them: each one clean through ui-sdk's bridge (K5), and the two that
// stand for the section streaming a scripted reply through `Chat` from `@ai-sdk/angular`.
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { scaled } from '../../../../../registry/testing/timeouts';
import { exampleNames, examples } from '../index';
import { AiElementsChatDemo } from './chat-demo';
import { AiElementsReasoningDemo } from './reasoning-demo';

// jsdom hides every `[popover]` element, as its UA sheet has no `:popover-open`. The registry's test setup
// adds this rule; the docs target does not load it, so this file adds it while it runs.
const shown = Object.assign(document.createElement('style'), { textContent: '[popover] { display: block !important }' });
// jsdom has no `Element.scrollTo`, which the chat demo's Message Scroller calls as a reply streams.
const scrollTo = Element.prototype.scrollTo;
beforeAll(() => {
  document.head.append(shown);
  Element.prototype.scrollTo = function (this: Element, options?: ScrollToOptions | number) {
    if (typeof options === 'object' && options.top !== undefined) this.scrollTop = options.top;
  } as Element['scrollTo'];
});
afterAll(() => {
  shown.remove();
  Element.prototype.scrollTo = scrollTo;
});

const NAMES = exampleNames.filter((name) => name.startsWith('ai-elements-'));
// Each test pays for its lazy import, and a replay streams for a few seconds.
const TIMEOUT_MS = scaled(20_000);

describe('AI Elements demos', () => {
  it('has a demo for every pattern', () => {
    expect(NAMES.length).toBe(33);
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.for(NAMES)('%s is agent-ready', { timeout: TIMEOUT_MS }, async (name) => {
    const component = (await examples[name].component()) as Type<unknown>;
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(component);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const result = await checkAgentReady(bridge, fixture, name);
      expect(result.failures.join('\n')).toBe('');
    } finally {
      fixture.destroy();
    }
  });

  it('reasoning replays its transcript through Chat: the line runs while the model thinks, then the answer lands', { timeout: TIMEOUT_MS }, async () => {
    const { container } = await render(AiElementsReasoningDemo);
    const title = () => container.querySelector('[data-slot=trace-title]')?.textContent?.trim();
    expect(title()).toBe('Thought for 5s');
    expect(container.textContent).toContain('Image optimization is the bottleneck.');

    await userEvent.click(screen.getByRole('button', { name: 'Replay' }));
    await waitFor(() => expect(title()).toBe('Thinking'), { timeout: TIMEOUT_MS });
    expect(container.querySelector('[data-slot=trace-line]')!.getAttribute('data-status')).toBe('running');
    expect(screen.queryByRole('button', { name: 'Replay' })).toBeNull();

    await waitFor(() => expect(screen.queryByRole('button', { name: 'Replay' })).not.toBeNull(), { timeout: TIMEOUT_MS });
    expect(title()).toBe('Thought for 5s');
    expect(container.querySelector('[data-slot=trace-line]')!.hasAttribute('data-status')).toBe(false);
    expect(container.textContent).toContain('the deploy should take under two minutes.');
  });

  it('chat sends the drafted message and streams a reply with a tool row and a code block', { timeout: TIMEOUT_MS }, async () => {
    const { container } = await render(AiElementsChatDemo);
    const count = (slot: string) => container.querySelectorAll('[data-slot=' + slot + ']').length;
    const before = { messages: count('message'), code: count('code-block') };
    const send = screen.getByRole('button', { name: 'Send' });
    expect((send as HTMLButtonElement).disabled).toBe(false);

    await userEvent.click(send);
    await waitFor(() => expect(count('message')).toBeGreaterThanOrEqual(before.messages + 2), { timeout: TIMEOUT_MS });
    await waitFor(() => expect((screen.getByRole('button', { name: 'Reset conversation' }) as HTMLButtonElement).disabled).toBe(false), {
      timeout: TIMEOUT_MS,
    });
    expect(count('trace-line')).toBeGreaterThan(0);
    expect(count('code-block')).toBeGreaterThan(before.code);
  });
});

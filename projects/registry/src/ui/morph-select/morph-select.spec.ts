import { Component, signal } from '@angular/core';
import { FormControl, ReactiveFormsModule, Validators } from '@angular/forms';
import { FormField, disabled, form } from '@angular/forms/signals';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { settle } from '@ui-sdk/core/testing';
import { onTestFinished } from 'vitest';
import { PopupLazy } from '@/lib/popup';
import { Select, SelectGroup, SelectGroupLabel, SelectItem, SelectSeparator, SelectTrigger, SelectValue } from '@/components/ui/select/select';
import { MorphSelectContent } from './morph-select';

const PARTS = [MorphSelectContent, PopupLazy, Select, SelectGroup, SelectGroupLabel, SelectItem, SelectSeparator, SelectTrigger, SelectValue];
const planSelect = ({ root = 'placeholder="Select a plan"', content = '' } = {}) => `
  <ng-container t0Select ${root}>
    <button t0SelectTrigger id="trigger" aria-label="Plan" aria-describedby="help"><span t0SelectValue id="value"></span></button>
    <div t0MorphSelectContent ${content}>
      <div t0SelectGroup>
        <div t0SelectGroupLabel>Plans</div>
        <div t0SelectItem value="free" label="Free">Free <span>0 a month</span></div>
        <div t0SelectItem value="pro" disabled>Pro</div>
        <div t0SelectItem value="scale">Scale</div>
      </div>
    </div>
  </ng-container>
  <button>After</button>`;

@Component({
  imports: [FormField, MorphSelectContent, Select, SelectItem, SelectTrigger, SelectValue],
  template: `
    <ng-container t0Select [formField]="order.plan">
      <button t0SelectTrigger aria-label="Plan"><span t0SelectValue></span></button>
      <div t0MorphSelectContent><div t0SelectItem value="scale">Scale</div></div>
    </ng-container>
  `,
})
class SignalFormHost {
  readonly model = signal({ plan: null as string | null, locked: false });
  readonly order = form(this.model, (path) => disabled(path.plan, ({ valueOf }) => valueOf(path.locked)));
}

const trigger = () => screen.getByRole('combobox', { name: 'Plan' });
const option = (name: string | RegExp) => screen.getByRole('option', { name });
const part = (name: string) => document.querySelector<HTMLElement>(`[data-slot="morph-select-${name}"]`)!;
const setup = async (options?: Parameters<typeof planSelect>[0]) => {
  const user = userEvent.setup();
  await render(planSelect(options), { imports: PARTS });
  const open = async () => {
    await user.click(trigger());
    await settle();
  };
  return { user, open };
};

/** A page with layout and Web Animations, which jsdom lacks: the trigger and the surface have a box, and each animation is written down. */
function animations(style: Readonly<Record<string, string>> = {}) {
  const started: { readonly slot: string | null; readonly frames: Keyframe[]; cancelled: boolean }[] = [];
  const animate = function (this: Element, frames: Keyframe[] | Keyframe) {
    const entry = { slot: this.getAttribute('data-slot'), frames: [frames].flat(), cancelled: false };
    started.push(entry);
    return { currentTime: 0, startTime: 0, onfinish: null, cancel: () => void (entry.cancelled = true) };
  };
  const box = vi.spyOn(Element.prototype, 'getBoundingClientRect').mockImplementation(function (this: Element) {
    const [width, height] = this.getAttribute('data-slot') === 'select-trigger' ? [100, 32] : [200, 152];
    return new DOMRect(0, 0, width, height);
  });
  Object.assign(Element.prototype, { animate, getAnimations: () => [] });
  for (const [name, value] of Object.entries(style)) document.documentElement.style.setProperty(name, value);
  onTestFinished(() => {
    box.mockRestore();
    for (const name of ['animate', 'getAnimations']) Reflect.deleteProperty(Element.prototype, name);
    document.documentElement.removeAttribute('style');
  });
  return started;
}
const SPRING = { '--motion-movement': '1', '--motion-speed': '1', '--motion-spring-morph-response': '0.35', '--motion-spring-morph-damping': '1' };

describe('MorphSelectContent', () => {
  it('is the list of the select: named options in a listbox, and focus on the first', async () => {
    const { open } = await setup();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    await open();
    expect(screen.getByRole('listbox')).toHaveAttribute('data-slot', 'select-content');
    expect(screen.getAllByRole('option')).toHaveLength(3);
    expect(option(/Free/)).toHaveFocus();
    expect(trigger()).toHaveAttribute('aria-expanded', 'true');
  });

  it('copies the trigger for the eye alone: no id, no name and no slot twice', async () => {
    const { open } = await setup({ root: 'defaultValue="scale"' });
    expect(part('lid')).toBeEmptyDOMElement();
    await open();
    expect(part('lid')).toHaveTextContent('Scale');
    expect(part('lid')).toHaveAttribute('aria-hidden', 'true');
    expect(part('lid')).toHaveAttribute('inert');
    expect(document.querySelectorAll('#trigger, #value')).toHaveLength(2);
    expect(document.querySelectorAll('[data-slot="select-trigger"]')).toHaveLength(1);
    expect(part('lid').querySelector('[aria-label], [aria-describedby], [aria-controls], [role]')).toBeNull();
    expect(screen.getAllByRole('combobox')).toHaveLength(1);
  });

  it('shows the value that is chosen in the copy too, while the list stays open', async () => {
    const { user, open } = await setup({ root: 'multiple' });
    await open();
    await user.click(option('Scale'));
    await user.click(option(/Free/));
    await settle();
    expect(part('lid').textContent?.trim()).toBe(trigger().textContent?.trim());
    expect(part('lid')).toHaveTextContent(/Scale/);
  });

  it('works from the keyboard: opens, skips the disabled option, finds one by its first letter and chooses', async () => {
    const { user } = await setup();
    trigger().focus();
    await user.keyboard('{Enter}');
    await settle();
    await user.keyboard('{ArrowDown}');
    expect(option('Scale')).toHaveFocus();
    await user.keyboard('{Home}s');
    expect(option('Scale')).toHaveFocus();
    await user.keyboard('{Enter}');
    await settle();
    expect(screen.queryByRole('listbox')).not.toBeInTheDocument();
    expect(trigger()).toHaveTextContent('Scale');
    expect(trigger()).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    await settle();
    await user.keyboard('{Home}{Escape}');
    await settle();
    expect(trigger()).toHaveTextContent('Scale');
    expect(trigger()).toHaveFocus();
  });

  it.each(['', '[virtualFocus]="true"'])('moves its highlight with the option the keys are on: %s', async (root) => {
    const { user, open } = await setup({ root });
    const targets = () => [...document.querySelectorAll('[data-highlight-target]')].map((row) => row.getAttribute('value'));
    await open();
    expect(targets()).toEqual(['free']);
    await user.keyboard('{ArrowDown}');
    await settle();
    expect(targets()).toEqual(['scale']);
  });

  it('hands its inputs to the list, and puts the class on it', async () => {
    const { user, open } = await setup({ content: 'align="end" class="w-72" initialFocus="content" finalFocus="none" keepMounted [collisionPadding]="20"' });
    await open();
    const list = screen.getByRole('listbox');
    expect(list).toHaveAttribute('data-align', 'end');
    // Firefox reads an `align` attribute as a text alignment.
    expect(list).not.toHaveAttribute('align');
    expect(list).toHaveClass('w-72', 'max-w-(--available-width)');
    expect(list).not.toHaveClass('w-max');
    expect(list).toHaveFocus();
    await user.keyboard('{Escape}');
    await settle();
    expect(trigger()).not.toHaveFocus();
  });

  it('makes lazy rows before the list is measured', async () => {
    const user = userEvent.setup();
    await render(
      `<ng-container t0Select [items]="['a', 'b']" defaultValue="b">
        <button t0SelectTrigger aria-label="Plan"><span t0SelectValue></span></button>
        <div t0MorphSelectContent><div *t0PopupLazy><div t0SelectItem value="a">a</div><div t0SelectItem value="b">b</div></div></div>
      </ng-container>`,
      { imports: PARTS },
    );
    expect(trigger()).toHaveTextContent('b');
    expect(document.querySelector('[data-slot="select-item"]')).toBeNull();
    // jsdom has no popover, so the event the browser fires as it shows one is sent by hand.
    const toggle = Object.assign(new Event('beforetoggle'), { newState: 'open' });
    document.querySelector('[t0MorphSelectContent]')!.dispatchEvent(toggle);
    expect(document.querySelectorAll('[data-slot="select-item"]')).toHaveLength(2);
    await user.click(trigger());
    await settle();
    expect(option('b')).toHaveAttribute('aria-selected', 'true');
  });

  it('grows from the box of the trigger, and hides the trigger until the list is gone', async () => {
    const started = animations(SPRING);
    const { user, open } = await setup();
    await open();
    const grow = started.find(({ slot, frames }) => slot === 'morph-select-surface' && 'width' in frames[0]!)!;
    expect([grow.frames[0]!['width'], grow.frames[0]!['height']]).toEqual(['100px', '32px']);
    expect(parseFloat(String(grow.frames.at(-1)!['width']))).toBeCloseTo(200, 0);
    const cover = started.find(({ slot }) => slot === 'select-trigger')!;
    expect(cover.frames).toEqual([{ opacity: 0 }]);
    expect(cover.cancelled).toBe(false);
    await user.keyboard('{Escape}');
    await settle();
    expect(cover.cancelled).toBe(true);
  });

  it.each([
    ['reduced motion', { ...SPRING, '--motion-movement': '0' }],
    ['no motion', { ...SPRING, '--motion-movement': '0', '--motion-speed': '0' }],
  ])('does not grow under %s', async (_name, style) => {
    const started = animations(style);
    const { open } = await setup();
    await open();
    expect(started.filter(({ slot }) => slot === 'morph-select-surface')).toEqual([]);
  });

  it('works with a reactive form', async () => {
    const user = userEvent.setup();
    const plan = new FormControl<string | null>(null, Validators.required);
    await render(planSelect({ root: '[formControl]="plan"' }), { imports: [...PARTS, ReactiveFormsModule], componentProperties: { plan } });
    await user.click(trigger());
    await settle();
    await user.click(option('Scale'));
    await settle();
    expect(plan.value).toBe('scale');
    expect(plan.touched).toBe(true);
    plan.setValue('free');
    await settle();
    expect(trigger()).toHaveTextContent('Free');
  });

  it('works with a signal form', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(SignalFormHost);
    await user.click(trigger());
    await settle();
    await user.click(option('Scale'));
    expect(fixture.componentInstance.model().plan).toBe('scale');
    fixture.componentInstance.model.update((value) => ({ ...value, locked: true }));
    await fixture.whenStable();
    expect(trigger()).toBeDisabled();
  });

  it('lets an agent find it by name and set its value', async () => {
    await setup();
    const agent = createAgent();
    const result = await agent.act({ steps: [{ ref: 'Plan', action: 'setValue', args: ['Scale'] }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(trigger()).toHaveTextContent('Scale');
  });
});

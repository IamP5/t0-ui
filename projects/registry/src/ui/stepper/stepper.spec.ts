import { Component, PLATFORM_ID, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { By } from '@angular/platform-browser';
import { render, screen, within } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import { checkDirection, checkServer, mount as mountPrimitive } from '@ui-sdk/core/testing';
import { removeAnnouncers } from '../../../testing/announcers';
import { Button } from '../button/button';
import {
  Stepper,
  StepperContent,
  StepperContents,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
  stepper,
  type StepperValueChange,
} from './stepper';

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();
const entries = () => agent.snapshot().filter((entry) => !entry.offPage && !summaries.includes(entry.component));

const imports = [
  Button,
  Stepper,
  StepperContent,
  StepperContents,
  StepperDescription,
  StepperIndicator,
  StepperItem,
  StepperList,
  StepperSeparator,
  StepperTitle,
  StepperTrigger,
];
const item = (value: string, attributes = '') => `
  <li t0StepperItem value="${value}" ${attributes}>
    <button t0StepperTrigger><span t0StepperIndicator></span><span t0StepperTitle>The ${value}</span><span t0StepperDescription>about {{ '${value}' }}</span></button>
    <span t0StepperSeparator></span>
  </li>`;
const flow = (attributes = '', items = [item('cart'), item('address'), item('payment'), item('review')].join('')) => `
  <div t0Stepper #s="t0Stepper" aria-label="Checkout" ${attributes}>
    <ol t0StepperList>${items}</ol>
    <div t0StepperContents>
      <div t0StepperContent value="cart">Cart content <button t0Button (click)="s.next()">Inside next</button></div>
      <div t0StepperContent value="address">Address content</div>
      <div t0StepperContent value="payment">Payment content</div>
      <div t0StepperContent value="review">Review content</div>
      <div t0StepperContent value="done" aria-label="Thanks">Done content</div>
    </div>
    <button t0Button (click)="s.previous()">Back</button>
    <button t0Button (click)="s.next()">Next</button>
    <output>{{ s.state().current }} of {{ s.state().total }}</output>
  </div>`;

const group = () => screen.getByRole('group', { name: 'Checkout' });
const triggers = () => [...group().querySelectorAll<HTMLElement>('[data-slot="stepper-trigger"]')];
const trigger = (value: string) => triggers().find((element) => element.querySelector('[data-slot="stepper-title"]')!.textContent === `The ${value}`)!;
const where = (attribute: string, slot = 'stepper-item') =>
  [...group().querySelectorAll(`[data-slot="${slot}"]`)].flatMap((element, index) => (element.hasAttribute(attribute) ? [index + 1] : []));
const shown = () => [...group().querySelectorAll('[data-slot="stepper-content"]')].filter((element) => !element.hasAttribute('hidden')).map((element) => element.textContent!.trim().split(' ')[0]);
const said = () => document.querySelector('[data-ui-sdk-announcer] [role="status"], [data-ui-sdk-announcer][role="status"]')?.textContent ?? '';

describe('Stepper', () => {
  afterEach(() => {
    removeAnnouncers();
    vi.useRealTimers();
  });

  it('starts on the first step that is not disabled, with one content', async () => {
    await render(flow('', [item('cart', 'disabled'), item('address'), item('payment')].join('')), { imports });
    expect(where('data-current')).toEqual([2]);
    expect(where('data-upcoming')).toEqual([3]);
    expect(shown()).toEqual(['Address']);
    expect(triggers().map((element) => element.getAttribute('aria-current'))).toEqual([null, 'step', null]);
    expect(triggers().map((element) => element.tabIndex)).toEqual([-1, 0, -1]);
  });

  it('marks what is behind the step as complete, for the eye and for a screen reader', async () => {
    await render(flow('defaultValue="payment"'), { imports });
    expect(where('data-complete')).toEqual([1, 2]);
    expect(where('data-complete', 'stepper-separator')).toEqual([1, 2]);
    expect(trigger('cart')).toHaveAccessibleName(/^The cart.*Completed$/);
    expect(trigger('payment')).toHaveAccessibleName(/^The payment ?about payment$/);
    const swap = (value: string) => [...trigger(value).querySelector('.motion-swap')!.children].map((child) => child.getAttribute('data-swap'));
    expect(swap('cart')).toEqual(['out', 'out', null]);
    expect(swap('payment')).toEqual([null, 'out', 'out']);
    expect(trigger('payment').querySelector('[data-slot="stepper-indicator"]')!.textContent).toContain('3');
  });

  it('names each content after the title of its step', async () => {
    await render(flow('defaultValue="address"'), { imports });
    expect(screen.getByRole('group', { name: 'The address' })).toHaveTextContent('Address content');
  });

  it('names the content by an id that the app gives to the title', async () => {
    await render(
      `<div t0Stepper aria-label="Checkout"><ol t0StepperList><li t0StepperItem value="a"><button t0StepperTrigger id="mine"><span t0StepperTitle id="own">The first</span></button></li></ol><div t0StepperContent value="a">A</div></div>`,
      { imports },
    );
    expect(screen.getByRole('button')).toHaveAttribute('id', 'mine');
    expect(screen.getByRole('group', { name: 'The first' })).toHaveAttribute('aria-labelledby', 'own');
  });

  it('names the content after the button of a step that has no title', async () => {
    await render(
      `<div t0Stepper aria-label="Checkout"><ol t0StepperList><li t0StepperItem value="a"><button t0StepperTrigger aria-label="First"></button></li></ol><div t0StepperContent value="a">A</div></div>`,
      { imports },
    );
    expect(screen.getByRole('group', { name: 'First' })).toHaveTextContent('A');
  });

  it('goes to any step with a click, Enter and Space', async () => {
    const user = userEvent.setup();
    const values: string[] = [];
    await render(flow('(valueChange)="values.push($event)"'), { imports, componentProperties: { values } });
    await user.click(trigger('review'));
    expect(shown()).toEqual(['Review']);
    expect(where('data-complete')).toEqual([1, 2, 3]);
    await user.keyboard('{ArrowLeft}{Enter}');
    expect(shown()).toEqual(['Payment']);
    await user.keyboard('{Home} ');
    expect(shown()).toEqual(['Cart']);
    expect(where('data-complete')).toEqual([]);
    expect(values).toEqual(['review', 'payment', 'cart']);
  });

  it('moves focus with the arrow keys and shows nothing new until a press', async () => {
    const user = userEvent.setup();
    await render(flow(), { imports });
    await user.tab();
    expect(trigger('cart')).toHaveFocus();
    await user.keyboard('{ArrowRight}{ArrowRight}');
    expect(trigger('payment')).toHaveFocus();
    await user.keyboard('{End}{ArrowRight}');
    expect(trigger('review')).toHaveFocus();
    expect(shown()).toEqual(['Cart']);
    await user.tab();
    expect(screen.getByRole('button', { name: 'Inside next' })).toHaveFocus();
    await user.tab({ shift: true });
    expect(trigger('cart')).toHaveFocus();
  });

  it('keeps the attributes of the stepper on the button of a step', async () => {
    const user = userEvent.setup();
    await render(flow('linear'), { imports });
    await user.click(screen.getByRole('button', { name: 'Next' }));
    for (const element of triggers()) expect(element).toHaveAttribute('type', 'button');
    expect(triggers()).toHaveLength(4);
    expect(triggers().map((element) => element.id.replace(/^.*-(?=\w+-trigger$)/, ''))).toEqual(['cart-trigger', 'address-trigger', 'payment-trigger', 'review-trigger']);
    expect(triggers().map((element) => element.tabIndex)).toEqual([-1, 0, -1, -1]);
  });

  it('uses the up and down keys in a vertical stepper', async () => {
    const user = userEvent.setup();
    await render(flow('orientation="vertical"'), { imports });
    await user.tab();
    await user.keyboard('{ArrowRight}');
    expect(trigger('cart')).toHaveFocus();
    await user.keyboard('{ArrowDown}');
    expect(trigger('address')).toHaveFocus();
  });

  it('keeps later steps out of reach in a linear flow, and lets a person go back', async () => {
    const user = userEvent.setup();
    const { rerender } = await render(flow('linear [value]="value"'), { imports, componentProperties: { value: 'address' } });
    const locked = () => triggers().map((element) => element.getAttribute('aria-disabled'));
    expect(locked()).toEqual([null, null, 'true', 'true']);
    trigger('review').click();
    expect(shown()).toEqual(['Address']);
    await rerender({ componentProperties: { value: 'done' } });
    expect(locked()).toEqual([null, null, null, null]);
    await user.click(trigger('cart'));
    expect(shown()).toEqual(['Done']);
  });

  it('opens the step after a complete one in a linear flow', async () => {
    const user = userEvent.setup();
    await render(flow('linear', [item('cart', '[complete]="true"'), item('address', 'complete'), item('payment'), item('review')].join('')), { imports });
    expect(triggers().map((element) => element.getAttribute('aria-disabled'))).toEqual([null, null, null, 'true']);
    expect(where('data-complete')).toEqual([1, 2]);
    await user.click(trigger('payment'));
    expect(shown()).toEqual(['Payment']);
  });

  it('does not wait for a disabled step in a linear flow', async () => {
    await render(flow('linear', [item('cart', 'complete'), item('address', 'disabled'), item('payment'), item('review')].join('')), { imports });
    expect(triggers().map((element) => element.getAttribute('aria-disabled'))).toEqual([null, 'true', null, 'true']);
  });

  it('marks an invalid step in place of a complete one, and says so', async () => {
    await render(flow('defaultValue="payment"', [item('cart', 'invalid complete'), item('address', '[complete]="false"'), item('payment')].join('')), { imports });
    expect(where('data-invalid')).toEqual([1]);
    expect(where('data-complete')).toEqual([]);
    expect(trigger('cart')).toHaveAccessibleName(/^The cart.*Needs attention$/);
    expect(where('data-upcoming')).toEqual([2]);
  });

  it('does not go to a disabled step, and Next and Back pass over it', async () => {
    const user = userEvent.setup();
    await render(flow('', [item('cart'), item('address', 'disabled'), item('payment')].join('')), { imports });
    trigger('address').click();
    expect(shown()).toEqual(['Cart']);
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(shown()).toEqual(['Payment']);
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(shown()).toEqual(['Payment']);
    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(shown()).toEqual(['Cart']);
  });

  it('ends with a value that no step has, and goes back from there', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(flow('[(value)]="value"'), { imports, componentProperties: { value: signal('done') } });
    expect(where('data-complete')).toEqual([1, 2, 3, 4]);
    expect(where('data-current')).toEqual([]);
    expect(shown()).toEqual(['Done']);
    expect(screen.getByRole('status')).toHaveTextContent('4 of 4');
    expect(triggers().map((element) => element.tabIndex)).toEqual([0, -1, -1, -1]);
    await user.click(screen.getByRole('button', { name: 'Back' }));
    await fixture.whenStable();
    expect(shown()).toEqual(['Review']);
  });

  it('reports why a step changes, and a canceled change stays out', async () => {
    const user = userEvent.setup();
    const reasons: string[] = [];
    const values: string[] = [];
    let refuse = false;
    await render(flow('(valueChange)="values.push($event)" (beforeValueChange)="before($event)"'), {
      imports,
      componentProperties: {
        values,
        before: (change: StepperValueChange) => {
          reasons.push(`${change.reason}:${change.value}`);
          if (refuse) change.cancel();
        },
      },
    });
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await user.click(trigger('review'));
    refuse = true;
    await user.click(screen.getByRole('button', { name: 'Back' }));
    expect(reasons).toEqual(['next-press:address', 'item-press:review', 'previous-press:payment']);
    expect(values).toEqual(['address', 'review']);
    expect(shown()).toEqual(['Review']);
  });

  it('moves focus to the new content when the button that was pressed goes away with the old one', async () => {
    const user = userEvent.setup();
    await render(flow(), { imports });
    await user.click(screen.getByRole('button', { name: 'Inside next' }));
    await vi.waitFor(() => expect(screen.getByRole('group', { name: 'The address' })).toHaveFocus());
    await new Promise((done) => setTimeout(done, 50));
    expect(said()).toBe('');
  });

  it('leaves focus on a button outside, and says which step shows', async () => {
    const user = userEvent.setup();
    await render(flow(), { imports });
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(screen.getByRole('button', { name: 'Next' })).toHaveFocus();
    await vi.waitFor(() => expect(document.body.textContent).toContain('Step 2 of 4: The address'));
  });

  it('says what the app writes, or nothing', async () => {
    const user = userEvent.setup();
    const announcement = vi.fn((_progress: unknown, title: string) => (title === 'The address' ? 'Schritt 2: address' : ''));
    await render(flow('[announcement]="announcement"'), { imports, componentProperties: { announcement } });
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await vi.waitFor(() => expect(document.body.textContent).toContain('Schritt 2: address'));
    await user.click(screen.getByRole('button', { name: 'Next' }));
    await vi.waitFor(() => expect(announcement).toHaveBeenLastCalledWith(expect.objectContaining({ current: 3, total: 4, value: 'payment' }), 'The payment'));
  });

  it('says the name of the last content when a button outside ends the flow', async () => {
    const user = userEvent.setup();
    const { fixture } = await render(flow('defaultValue="review"') + `<button t0Button (click)="end()">Finish</button>`, {
      imports,
      componentProperties: { end: () => fixture.debugElement.query(By.directive(Stepper)).injector.get(Stepper).goTo('done') },
    });
    await user.click(screen.getByRole('button', { name: 'Finish' }));
    expect(shown()).toEqual(['Done']);
    await vi.waitFor(() => expect(said()).toBe('Thanks'));
  });

  it('asks the app what to say at the end too', async () => {
    const announcement = vi.fn(() => '');
    const value = signal('review');
    const { fixture } = await render(flow('[value]="value()" [announcement]="announcement"'), { imports, componentProperties: { value, announcement } });
    value.set('done');
    await fixture.whenStable();
    await vi.waitFor(() => expect(announcement).toHaveBeenCalledWith(expect.objectContaining({ ended: true, current: 4, total: 4, value: 'done' }), 'Thanks'));
  });

  it('gives a step that is added later its place', async () => {
    @Component({
      imports,
      template: `<div t0Stepper defaultValue="b" aria-label="Checkout">
        <ol t0StepperList>
          @for (step of steps(); track step) {
            <li t0StepperItem [value]="step"><button t0StepperTrigger><span t0StepperIndicator></span><span t0StepperTitle>{{ step }}</span></button></li>
          }
        </ol>
      </div>`,
    })
    class Host {
      readonly steps = signal(['b', 'c']);
    }
    const { fixture } = await render(Host);
    const numbers = () => triggers().map((element) => element.querySelector('[data-slot="stepper-indicator"]')!.textContent!.trim()[0]);
    fixture.componentInstance.steps.set(['a', 'b', 'c']);
    await fixture.whenStable();
    expect(numbers()).toEqual(['1', '2', '3']);
    expect(where('data-complete')).toEqual([1]);
    expect(where('data-current')).toEqual([2]);
    fixture.componentInstance.steps.set(['b', 'c']);
    await fixture.whenStable();
    expect(where('data-current')).toEqual([1]);
  });

  it('follows the steps when the app puts them in another order', async () => {
    @Component({
      imports,
      template: `<div t0Stepper #s="t0Stepper" defaultValue="b" aria-label="Checkout">
        <ol t0StepperList>
          @for (step of steps(); track step) {
            <li t0StepperItem [value]="step"><button t0StepperTrigger><span t0StepperIndicator></span><span t0StepperTitle>{{ step }}</span></button></li>
          }
        </ol>
        <button (click)="s.next()">Next</button>
      </div>`,
    })
    class Host {
      readonly steps = signal(['a', 'b', 'c']);
    }
    const user = userEvent.setup();
    const { fixture } = await render(Host);
    const numbers = () => triggers().map((element) => element.querySelector('[data-slot="stepper-indicator"]')!.textContent!.trim()[0]);
    for (const order of [['c', 'b', 'a'], ['a', 'b', 'c'], ['c', 'b', 'a']]) {
      fixture.componentInstance.steps.set(order);
      await fixture.whenStable();
      expect(numbers()).toEqual(['1', '2', '3']);
      expect([where('data-complete'), where('data-current')]).toEqual([[1], [2]]);
    }
    await user.click(screen.getByRole('button', { name: 'Next' }));
    expect(where('data-current')).toEqual([3]);
  });

  it('stays on the step it started on when the app adds or disables one, and names the next from the page', async () => {
    const announcement = vi.fn(() => '');
    @Component({
      imports,
      template: `<div t0Stepper aria-label="Checkout" [announcement]="announcement">
        <ol t0StepperList>
          @for (step of steps(); track step) {
            <li t0StepperItem [value]="step" [disabled]="step === off()"><button t0StepperTrigger><span t0StepperTitle>The {{ step }}</span></button></li>
          }
        </ol>
      </div>`,
    })
    class Host {
      readonly announcement = announcement;
      readonly steps = signal<string[]>([]);
      readonly off = signal('');
    }
    const { fixture } = await render(Host);
    const set = async (steps: string[], off = '') => {
      fixture.componentInstance.steps.set(steps);
      fixture.componentInstance.off.set(off);
      await fixture.whenStable();
      return where('data-current');
    };
    expect(await set(['one', 'two'])).toEqual([1]);
    expect(await set(['zero', 'one', 'two'])).toEqual([2]);
    expect(await set(['zero', 'one', 'two'], 'one')).toEqual([2]);
    expect(announcement).not.toHaveBeenCalled();
    expect(await set(['two', 'three'])).toEqual([1]);
    await vi.waitFor(() => expect(announcement).toHaveBeenLastCalledWith(expect.objectContaining({ value: 'two', current: 1 }), 'The two'));
  });

  it('draws the whole flow on the server', async () => {
    TestBed.configureTestingModule({ providers: [{ provide: PLATFORM_ID, useValue: 'server' }] });
    await render(flow('defaultValue="address"'), { imports });
    expect(where('data-complete')).toEqual([1]);
    expect(where('data-current')).toEqual([2]);
    expect(shown()).toEqual(['Address']);
    expect(triggers().map((element) => element.tabIndex)).toEqual([-1, 0, -1, -1]);
  });

  it('lets a user class win on each part', async () => {
    await render(
      `<div t0Stepper aria-label="Checkout" class="w-80 [--stepper-marker:--spacing(12)]">
        <ol t0StepperList class="w-60"><li t0StepperItem value="a" class="px-4"><button t0StepperTrigger class="w-fit"><span t0StepperIndicator class="rounded-sm"></span><span t0StepperTitle class="mt-4">A</span></button></li></ol>
        <div t0StepperContents class="flex-none"><div t0StepperContent value="a" class="text-base">A</div></div>
      </div>`,
      { imports },
    );
    expect(group()).toHaveClass('w-80', '[--stepper-marker:--spacing(12)]');
    expect(group()).not.toHaveClass('w-full');
    expect(group()).not.toHaveClass('[--stepper-marker:--spacing(7)]');
    const indicator = group().querySelector('[data-slot="stepper-indicator"]');
    expect(indicator).toHaveClass('rounded-sm');
    expect(indicator).not.toHaveClass('rounded-full');
    expect(group().querySelector('[data-slot="stepper-content"]')).not.toHaveClass('text-sm');
  });

  describe('with an agent', () => {
    it('lists the steps by their titles and shows one', async () => {
      await render(flow(), { imports });
      for (const entry of entries()) expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
      const found = entries().find((entry) => entry.label === 'Checkout');
      expect(found).toMatchObject({ actions: ['setValue'] });
      expect(found?.items?.map((entry) => entry.label)).toEqual(['The cart', 'The address', 'The payment', 'The review']);
      expect(found?.items?.map((entry) => entry.value)).toEqual(['cart', 'address', 'payment', 'review']);
      const result = await agent.act({ steps: [{ ref: 'Checkout', action: 'setValue', args: ['payment'] }] });
      expect(result.ok, result.error?.message).toBe(true);
      expect(shown()).toEqual(['Payment']);
    });

    it('finds each step by its name, and presses it', async () => {
      await render(flow(), { imports });
      const step = entries().find((entry) => entry.component === 'stepper-trigger' && entry.label?.startsWith('The review'));
      const result = await agent.act({ steps: [{ ref: step!.ref, action: 'press' }] });
      expect(result.ok, result.error?.message).toBe(true);
      expect(shown()).toEqual(['Review']);
    });

    it('stops it where a person would stop in a linear flow', async () => {
      await render(flow('linear defaultValue="address"'), { imports });
      const result = await agent.act({ steps: [{ ref: 'Checkout', action: 'setValue', args: ['review'] }] });
      expect(result.ok).toBe(false);
      expect(result.error?.message).toContain('is disabled now');
      const unknown = await agent.act({ steps: [{ ref: 'Checkout', action: 'setValue', args: ['nowhere'] }] });
      expect(unknown.ok).toBe(false);
      expect(shown()).toEqual(['Address']);
    });
  });

  describe('the primitive', () => {
    const steps = ['a', 'b', 'c'].map((value) => ({ value }));
    const markup = `<root aria-label="Flow"><trigger value="a">A</trigger><trigger value="b">B</trigger><trigger value="c">C</trigger><content value="a">1</content><content value="b">2</content></root>`;

    it('moves between steps with the keys, in both directions of reading', async () => {
      const view = mountPrimitive(stepper, { steps }, markup);
      try {
        await view.keys('Tab', 'ArrowRight', 'Enter');
        expect(view.state.value).toBe('b');
        expect(view.changes.at(-1)).toMatchObject({ key: 'value', source: 'keyboard' });
        expect(view.state.direction).toBe('right');
        await view.keys('Home', 'Space');
        expect(view.state).toMatchObject({ value: 'a', direction: 'left' });
      } finally {
        view.unmount();
      }
      await checkDirection(stepper, { steps }, markup);
    });

    it('renders on the server', () => {
      checkServer(stepper, { steps }, markup);
    });
  });

  it('has one list of steps, with a separator that says nothing', async () => {
    await render(flow(), { imports });
    expect(within(screen.getByRole('list')).getAllByRole('listitem')).toHaveLength(4);
    for (const separator of group().querySelectorAll('[data-slot="stepper-separator"]')) expect(separator).toHaveAttribute('aria-hidden', 'true');
  });
});

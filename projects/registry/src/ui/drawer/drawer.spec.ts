import { Component, signal, viewChild } from '@angular/core';
import { render, screen, waitFor } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { createAgent } from '@ui-sdk/angular/agent';
import {
  Drawer as UiDrawer,
  DrawerClose as UiDrawerClose,
  DrawerContent as UiDrawerContent,
  DrawerTitle as UiDrawerTitle,
  DrawerTrigger as UiDrawerTrigger,
  type SheetPhysics,
  type SnapPoint,
} from '@ui-sdk/angular/drawer';
import { Button } from '@/components/ui/button/button';
import { MOTION_CHANGE } from '@/lib/motion-policy';
import {
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHandle,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
} from './drawer';

const imports = [
  Button,
  Drawer,
  DrawerBackdrop,
  DrawerClose,
  DrawerContent,
  DrawerDescription,
  DrawerFooter,
  DrawerHandle,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
];

const delivery = (rootAttrs = '', contentAttrs = '') => `
  <ng-container t0Drawer ${rootAttrs}>
    <button t0DrawerTrigger>Open drawer</button>
    <div t0DrawerBackdrop></div>
    <div t0DrawerContent ${contentAttrs}>
      <div t0DrawerHeader>
        <h2 t0DrawerTitle>Delivery</h2>
        <p t0DrawerDescription>Pick a delivery time.</p>
      </div>
      <input aria-label="Note" />
      <div t0DrawerFooter>
        <button t0DrawerClose value="confirm">Confirm time</button>
        <button t0DrawerClose>Cancel</button>
      </div>
    </div>
  </ng-container>`;

// `more` and `closed` summarize components the snapshot left out; they are not controls.
const summaries = ['more', 'closed'];
const agent = createAgent();

describe('Drawer', () => {
  it('opens from its trigger, named by its title and described by its description', async () => {
    const user = userEvent.setup();
    await render(delivery(), { imports });
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    const trigger = screen.getByRole('button', { name: 'Open drawer' });
    expect(trigger).toHaveAttribute('aria-haspopup', 'dialog');

    await user.click(trigger);
    const drawer = screen.getByRole('dialog', { name: 'Delivery' });
    expect(drawer).toHaveAccessibleDescription('Pick a delivery time.');
    expect(drawer).toHaveAttribute('aria-modal', 'true');
    expect(trigger).toHaveAttribute('aria-controls', drawer.id);
    expect(trigger).toHaveAttribute('data-open');
    expect(screen.getByRole('textbox', { name: 'Note' })).toHaveFocus();
  });

  it('opens with Enter and Space, and Escape returns focus to the trigger', async () => {
    const user = userEvent.setup();
    await render(delivery(), { imports });
    const trigger = screen.getByRole('button', { name: 'Open drawer' });
    for (const key of ['{Enter}', ' ']) {
      trigger.focus();
      await user.keyboard(key);
      expect(screen.getByRole('dialog', { name: 'Delivery' })).toBeInTheDocument();
      await user.keyboard('{Escape}');
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(trigger).toHaveFocus();
    }
  });

  it('closes from each close part and from a press on the backdrop', async () => {
    const user = userEvent.setup();
    await render(delivery(), { imports });
    const trigger = screen.getByRole('button', { name: 'Open drawer' });
    for (const name of ['Confirm time', 'Cancel']) {
      await user.click(trigger);
      await user.click(screen.getByRole('button', { name }));
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(trigger).toHaveFocus();
    }
    await user.click(trigger);
    await user.click(document.querySelector('[data-slot="drawer-backdrop"]')!);
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  it('reports the closing value through beforeOpenChange', async () => {
    const user = userEvent.setup();
    const change = vi.fn();
    await render(delivery('(beforeOpenChange)="change($event.value, $event.reason, $event.returnValue)"'), {
      imports,
      componentProperties: { change },
    });
    await user.click(screen.getByRole('button', { name: 'Open drawer' }));
    await user.click(screen.getByRole('button', { name: 'Confirm time' }));
    expect(change).toHaveBeenLastCalledWith(false, 'close-press', 'confirm');
  });

  it('stays open and reports the attempt when it is not dismissible', async () => {
    const user = userEvent.setup();
    const attempt = vi.fn();
    // A refused dismissal nudges the sheet with `Element.animate`, which jsdom does not have.
    const animate = vi.fn(() => ({ finished: Promise.resolve(), cancel: () => {}, finish: () => {} }));
    Object.defineProperty(Element.prototype, 'animate', { configurable: true, value: animate });
    onTestFinished(() => void Reflect.deleteProperty(Element.prototype, 'animate'));
    await render(delivery('[dismissible]="false" (dismissAttempt)="attempt($event.reason)"'), {
      imports,
      componentProperties: { attempt },
    });
    await user.click(screen.getByRole('button', { name: 'Open drawer' }));
    await user.keyboard('{Escape}');
    expect(attempt).toHaveBeenLastCalledWith('escape-key');
    expect(screen.getByRole('dialog', { name: 'Delivery' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it.each([
    [undefined, 'bottom', 'down', 'y'],
    ['top', 'top', 'up', 'y'],
    ['left', 'left', 'left', 'x'],
    ['right', 'right', 'right', 'x'],
    ['end', 'right', 'right', 'x'],
  ])('with side %s it comes from the %s and swipes %s', async (side, edge, direction, axis) => {
    const user = userEvent.setup();
    await render(delivery(side ? `side="${side}"` : ''), { imports });
    await user.click(screen.getByRole('button', { name: 'Open drawer' }));
    const drawer = screen.getByRole('dialog', { name: 'Delivery' });
    expect(drawer).toHaveAttribute('data-side', edge);
    expect(drawer).toHaveAttribute('data-swipe-direction', direction);
    expect(drawer).toHaveAttribute('data-swipe-axis', axis);
  });

  it('draws the swipe handle only when the root asks for it, first in the drawer', async () => {
    const user = userEvent.setup();
    await render(delivery('showSwipeHandle'), { imports });
    expect(screen.queryByRole('button', { name: 'Resize' })).not.toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Open drawer' }));
    const handle = screen.getByRole('button', { name: 'Resize' });
    const drawer = screen.getByRole('dialog', { name: 'Delivery' });
    expect(drawer.firstElementChild).toBe(handle);
    expect(handle).toHaveAttribute('aria-controls', drawer.id);
    expect(handle).toHaveFocus();

    await user.keyboard('{Enter}');
    expect(drawer).toBeInTheDocument();
  });

  it('has no swipe handle by default, and lets a handle you write take another name', async () => {
    await render(
      `<ng-container t0Drawer defaultOpen>
        <div t0DrawerContent>
          <button t0DrawerHandle aria-label="Grow the sheet"></button>
          <h2 t0DrawerTitle>Delivery</h2>
        </div>
      </ng-container>`,
      { imports },
    );
    expect(screen.queryByRole('button', { name: 'Resize' })).not.toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Grow the sheet' })).toHaveAttribute('data-slot', 'drawer-handle');
  });

  it('marks the content when the root has snap points', async () => {
    const user = userEvent.setup();
    await render(delivery('[snapPoints]="[0.5, 1]"'), { imports });
    await user.click(screen.getByRole('button', { name: 'Open drawer' }));
    expect(screen.getByRole('dialog', { name: 'Delivery' })).toHaveAttribute('data-snap-points', '');
  });

  it('leaves the snap point mark off without snap points', async () => {
    const user = userEvent.setup();
    await render(delivery(), { imports });
    await user.click(screen.getByRole('button', { name: 'Open drawer' }));
    expect(screen.getByRole('dialog', { name: 'Delivery' })).not.toHaveAttribute('data-snap-points');
  });

  it('is not modal with modal false', async () => {
    const user = userEvent.setup();
    await render(`${delivery('[modal]="false"')}<button>After</button>`, { imports });
    const trigger = screen.getByRole('button', { name: 'Open drawer' });
    await user.click(trigger);
    const drawer = screen.getByRole('dialog', { name: 'Delivery' });
    expect(drawer).not.toHaveAttribute('aria-modal');
    expect(trigger).toHaveAttribute('aria-expanded', 'true');
  });

  // ui-sdk's non-modal dialog closes on Escape only while focus is inside it (its Dialog page, `modal`). Base UI's
  // closes on an Escape anywhere, so shadcn's Non Modal demo closes after a press on the page and this one stays open.
  // ui-sdk's own parts do the same, so the part keeps the default.
  it.each([
    ['the part', delivery('[modal]="false"')],
    [
      "ui-sdk's own parts",
      `<ng-container uiDrawer [modal]="false">
        <button uiDrawerTrigger>Open drawer</button>
        <div uiDrawerContent><h2 uiDrawerTitle>Delivery</h2><button uiDrawerClose>Cancel</button></div>
      </ng-container>`,
    ],
  ])('keeps a non-modal drawer open on Escape once focus has left it, with %s', async (_, template) => {
    const user = userEvent.setup();
    await render(`${template}<p>Page</p>`, {
      imports: [...imports, UiDrawer, UiDrawerTrigger, UiDrawerContent, UiDrawerTitle, UiDrawerClose],
    });
    await user.click(screen.getByRole('button', { name: 'Open drawer' }));
    await user.click(screen.getByText('Page'));
    expect(document.activeElement).toBe(document.body);
    await user.keyboard('{Escape}');
    expect(screen.getByRole('dialog', { name: 'Delivery' })).toBeInTheDocument();

    await user.click(screen.getByRole('button', { name: 'Cancel' }));
    await user.click(screen.getByRole('button', { name: 'Open drawer' }));
    await user.keyboard('{Escape}');
    await waitFor(() => expect(screen.queryByRole('dialog')).not.toBeInTheDocument());
  });

  it('lets a user class win over the content class', async () => {
    const user = userEvent.setup();
    await render(delivery('', 'class="text-base max-h-96"'), { imports });
    await user.click(screen.getByRole('button', { name: 'Open drawer' }));
    const drawer = screen.getByRole('dialog', { name: 'Delivery' });
    expect(drawer).toHaveClass('text-base', 'max-h-96', 'bg-popover');
    expect(drawer).not.toHaveClass('text-sm');
    expect(drawer).not.toHaveClass('max-h-(--drawer-content-max-height,none)');
  });

  it('styles a trigger or close as a button only when it names a variant', async () => {
    const user = userEvent.setup();
    await render(
      `<ng-container t0Drawer>
        <button t0DrawerTrigger variant="outline" size="sm" class="px-6">Open</button>
        <div t0DrawerContent>
          <h2 t0DrawerTitle>T</h2>
          <button t0DrawerClose class="underline">Plain</button>
          <button t0DrawerClose variant="ghost">Ghost</button>
        </div>
      </ng-container>`,
      { imports },
    );
    const trigger = screen.getByRole('button', { name: 'Open' });
    expect(trigger).toHaveAttribute('data-variant', 'outline');
    expect(trigger).toHaveAttribute('data-size', 'sm');
    expect(trigger).toHaveClass('border-border', 'h-7', 'px-6');
    expect(trigger).not.toHaveClass('px-2.5');

    await user.click(trigger);
    const plain = screen.getByRole('button', { name: 'Plain' });
    expect(plain).not.toHaveAttribute('data-variant');
    expect(plain.getAttribute('class')).toBe('underline');
    expect(screen.getByRole('button', { name: 'Ghost' })).toHaveAttribute('data-size', 'default');
  });

  it('shows the backdrop only while open', async () => {
    const user = userEvent.setup();
    await render(delivery(), { imports });
    const backdrop = document.querySelector('[data-slot="drawer-backdrop"]')!;
    expect(backdrop).toHaveAttribute('hidden');
    await user.click(screen.getByRole('button', { name: 'Open drawer' }));
    expect(backdrop).not.toHaveAttribute('hidden');
    expect(backdrop).toHaveAttribute('data-open');
  });

  it('binds open and the snap point two ways', async () => {
    @Component({
      imports: [Drawer, DrawerContent, DrawerTitle, DrawerTrigger],
      template: `
        <ng-container t0Drawer [(open)]="open" [snapPoints]="[0.25, 1]" [(snapPoint)]="snapPoint">
          <button t0DrawerTrigger>Open</button>
          <div t0DrawerContent><h2 t0DrawerTitle>Bound</h2></div>
        </ng-container>
        <output>{{ open() ? 'open' : 'closed' }}</output>`,
    })
    class Bound {
      readonly open = signal(false);
      readonly snapPoint = signal<SnapPoint>(1);
    }
    const user = userEvent.setup();
    const { fixture } = await render(Bound);
    await user.click(screen.getByRole('button', { name: 'Open' }));
    expect(screen.getByText('open', { selector: 'output' })).toBeInTheDocument();

    fixture.componentInstance.snapPoint.set(0.25);
    await fixture.whenStable();
    expect(screen.getByRole('dialog', { name: 'Bound' })).toHaveAttribute('data-snap-point', '0.25');

    fixture.componentInstance.open.set(false);
    await fixture.whenStable();
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });

  describe('the spring of the sheet', () => {
    // `verification/motion/drawer.test.ts` draws it. Here it is what ui-sdk reads for its options.
    @Component({
      imports: [Drawer, DrawerContent, DrawerTitle],
      template: `
        <ng-container t0Drawer [physics]="physics()">
          <div t0DrawerContent><h2 t0DrawerTitle>Sheet</h2></div>
        </ng-container>`,
    })
    class Sprung {
      readonly physics = signal<Partial<SheetPhysics> | undefined>(undefined);
      readonly drawer = viewChild.required(Drawer, { read: UiDrawer });
    }
    const setLevel = (name: string, value: string) => {
      document.documentElement.style.setProperty(name, value);
      document.documentElement.dispatchEvent(new Event(MOTION_CHANGE));
    };
    afterEach(() => document.documentElement.removeAttribute('style'));

    it('is the one of the motion level, with what the user passes on top', async () => {
      const { fixture } = await render(Sprung);
      const { drawer, physics } = fixture.componentInstance;
      expect(drawer().physics()).toEqual({ response: 0.35, dampingRatio: 1 });

      physics.set({ response: 0.5, rubberBand: 1 });
      await fixture.whenStable();
      expect(drawer().physics()).toEqual({ response: 0.5, dampingRatio: 1, rubberBand: 1 });

      physics.set(undefined);
      setLevel('--motion-speed', '2');
      await fixture.whenStable();
      expect(drawer().physics()).toEqual({ response: 0.7, dampingRatio: 1 });
    });

    it.each(['--motion-speed', '--motion-movement'])('jumps while %s is 0, also with physics of the user', async (name) => {
      const { fixture } = await render(Sprung);
      const { drawer, physics } = fixture.componentInstance;
      physics.set({ response: 0.5, rubberBand: 1 });
      setLevel(name, '0');
      await fixture.whenStable();
      // Not 0: ui-sdk divides by the response.
      expect(drawer().physics()).toEqual({ response: 0.0001, rubberBand: 1 });
    });
  });

  it('keeps a nested drawer on top: Escape closes only the inner one, and the outer one is marked', async () => {
    const user = userEvent.setup();
    await render(
      `<ng-container t0Drawer>
        <button t0DrawerTrigger>Outer</button>
        <div t0DrawerContent>
          <h2 t0DrawerTitle>Outer title</h2>
          <ng-container t0Drawer>
            <button t0DrawerTrigger>Inner</button>
            <div t0DrawerContent><h2 t0DrawerTitle>Inner title</h2></div>
          </ng-container>
        </div>
      </ng-container>`,
      { imports },
    );
    await user.click(screen.getByRole('button', { name: 'Outer' }));
    await user.click(screen.getByRole('button', { name: 'Inner' }));
    expect(screen.getByRole('dialog', { name: 'Outer title' })).toHaveAttribute('data-nested-open');
    await user.keyboard('{Escape}');
    expect(screen.queryByRole('dialog', { name: 'Inner title' })).not.toBeInTheDocument();
    expect(screen.getByRole('dialog', { name: 'Outer title' })).not.toHaveAttribute('data-nested-open');
    expect(screen.getByRole('button', { name: 'Inner' })).toHaveFocus();
  });

  it('lets an agent open it, move it to a snap point and press Confirm time', async () => {
    const snap = vi.fn();
    const change = vi.fn();
    await render(
      delivery('[snapPoints]="[0.25, 1]" (snapPointChange)="snap($event)" (beforeOpenChange)="change($event.value, $event.returnValue)"'),
      { imports, componentProperties: { snap, change } },
    );
    const entries = agent
      .snapshot()
      .filter((entry) => !entry.offPage && !summaries.includes(entry.component));
    for (const entry of entries) {
      expect(entry.label, `${entry.component} ${entry.ref} has no name`).toBeTruthy();
    }
    expect(entries.map((entry) => [entry.component, entry.label, entry.actions])).toEqual([
      ['drawer', 'Open drawer', ['setOpen', 'setSnapPoint', 'press']],
    ]);

    const opened = await agent.act({ steps: [{ ref: 'Open drawer', action: 'setOpen', args: [true] }] });
    expect(opened.ok, opened.error?.message).toBe(true);
    const drawer = screen.getByRole('dialog', { name: 'Delivery' });

    const moved = await agent.act({ steps: [{ ref: 'Delivery', action: 'setSnapPoint', args: [0.25] }] });
    expect(moved.ok, moved.error?.message).toBe(true);
    expect(snap).toHaveBeenLastCalledWith(0.25);
    expect(drawer).toHaveAttribute('data-snap-point', '0.25');

    const pressed = await agent.act({ steps: [{ ref: 'Delivery', action: 'press', args: ['Confirm time'] }] });
    expect(pressed.ok, pressed.error?.message).toBe(true);
    expect(change).toHaveBeenLastCalledWith(false, 'confirm');
    expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
  });
});

import type { ComponentFixture } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { UiElements } from './ui-elements';

// jsdom has no layout and no top layer: the slider is moved by value, not by a drag, and where
// the alert dialog and the menu are placed is not covered. Neither are the `md:` and `xl:` classes.
const bridge = probeBridge();

async function act(fixture: ComponentFixture<unknown>, ...steps: { ref: string; action: string; args?: unknown[] }[]) {
  const result = await bridge.agent.act({ steps });
  fixture.detectChanges();
  await fixture.whenStable();
  return result;
}

const MENU_ITEMS = [
  'Mute Conversation',
  'Mark as Read',
  'Block User',
  'Share Conversation',
  'Copy Conversation',
  'Report Conversation',
  'Delete Conversation',
];

describe('UiElements', () => {
  it('shows every element with shadcn text, variant and starting state', async () => {
    const { container } = await render(UiElements);
    expect(
      ['Default button', 'Secondary', 'Outline', 'Ghost', 'Enable two-factor authentication'].map((name) => {
        const button = screen.getByRole('button', { name });
        return [button.textContent?.trim(), button.getAttribute('data-variant'), button.getAttribute('data-size')];
      }),
    ).toEqual([
      ['Button', 'default', 'default'],
      ['Secondary', 'secondary', 'default'],
      ['Outline', 'outline', 'default'],
      ['Ghost', 'ghost', 'default'],
      ['Enable', 'secondary', 'sm'],
    ]);
    expect(screen.getByText('Two-factor authentication')).toBeVisible();
    expect(screen.getByText('Verify via email or phone number.')).toBeVisible();
    const slider = screen.getByRole('slider', { name: 'Slider' });
    expect([slider.getAttribute('min'), slider.getAttribute('max'), slider.getAttribute('step')]).toEqual([
      '0',
      '1000',
      '10',
    ]);
    expect(slider).toHaveValue('500');
    expect(screen.getByRole('textbox', { name: 'Search by name' })).toHaveAttribute('placeholder', 'Name');
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveAttribute('placeholder', 'Message');
    expect(
      [...container.querySelectorAll('[data-slot="badge"]')].map((badge) => [
        badge.textContent?.trim(),
        badge.getAttribute('data-variant'),
      ]),
    ).toEqual([
      ['Badge', 'default'],
      ['Secondary', 'secondary'],
      ['Outline', 'outline'],
    ]);
    const fruit = screen.getByRole('radiogroup', { name: 'Fruit' });
    expect(fruit).toBeVisible();
    expect(screen.getByRole('radio', { name: 'Apple' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Banana' })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'First checkbox' })).toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Second checkbox' })).not.toBeChecked();
    expect(screen.getByRole('button', { name: 'Alert Dialog' })).toHaveAttribute('data-variant', 'outline');
    const group = screen.getByRole('group', { name: 'Conversation actions' });
    expect([...group.querySelectorAll('button')].map((button) => button.getAttribute('data-variant'))).toEqual([
      'outline',
      'outline',
    ]);
    expect(screen.getByRole('button', { name: 'Button Group' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'More actions' })).toHaveAttribute('aria-haspopup', 'menu');
    expect(screen.getByRole('switch', { name: 'Switch' })).toBeChecked();
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(screen.queryByRole('menu')).toBeNull();
  });

  it('is agent-ready, with fifteen controls that each have a name of their own', async () => {
    const { fixture } = await render(UiElements);
    const ready = await checkAgentReady(bridge, fixture, 'ui-elements');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([15, 19]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label])).toEqual([
      ['button', 'Default button'],
      ['button', 'Secondary'],
      ['button', 'Outline'],
      ['button', 'Ghost'],
      ['button', 'Enable two-factor authentication'],
      ['slider', 'Slider'],
      ['input', 'Search by name'],
      ['textarea', 'Message'],
      ['radio', 'Fruit'],
      ['checkbox', 'First checkbox'],
      ['checkbox', 'Second checkbox'],
      ['alert-dialog', 'Alert Dialog'],
      ['button', 'Button Group'],
      ['menu', 'More actions'],
      ['switch', 'Switch'],
    ]);
  });

  it.for(['Default button', 'Secondary', 'Outline', 'Ghost', 'Enable two-factor authentication', 'Button Group'])(
    'lets an agent press %s by its name',
    async (label) => {
      const { fixture } = await render(UiElements);
      const result = await act(fixture, { ref: label, action: 'press' });
      expect(result.ok, result.error?.message).toBe(true);
    },
  );

  it('moves the slider to the value an agent sets, through the change output', async () => {
    const { fixture } = await render(UiElements);
    const result = await act(fixture, { ref: 'Slider', action: 'setValue', args: [[750]] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(screen.getByRole('slider', { name: 'Slider' })).toHaveValue('750');
  });

  it('moves the slider one step of 10 on an arrow key', async () => {
    const { fixture } = await render(UiElements);
    const slider = screen.getByRole('slider', { name: 'Slider' });
    slider.focus();
    slider.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(screen.getByRole('slider', { name: 'Slider' })).toHaveValue('510');
  });

  it('takes a name and a message that an agent types', async () => {
    const { fixture } = await render(UiElements);
    const result = await act(
      fixture,
      { ref: 'Search by name', action: 'setValue', args: ['Ada'] },
      { ref: 'Message', action: 'setValue', args: ['Hello there'] },
    );
    expect(result.ok, result.error?.message).toBe(true);
    expect(screen.getByRole('textbox', { name: 'Search by name' })).toHaveValue('Ada');
    expect(screen.getByRole('textbox', { name: 'Message' })).toHaveValue('Hello there');
  });

  it('checks the radio an agent picks by its name', async () => {
    const { fixture } = await render(UiElements);
    const result = await act(fixture, { ref: 'Fruit', action: 'setValue', args: ['Banana'] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(screen.getByRole('radio', { name: 'Banana' })).toBeChecked();
    expect(screen.getByRole('radio', { name: 'Apple' })).not.toBeChecked();
  });

  it('flips both checkboxes and the switch when an agent sets them', async () => {
    const { fixture } = await render(UiElements);
    const result = await act(
      fixture,
      { ref: 'First checkbox', action: 'setChecked', args: [false] },
      { ref: 'Second checkbox', action: 'setChecked', args: [true] },
      { ref: 'Switch', action: 'setChecked', args: [false] },
    );
    expect(result.ok, result.error?.message).toBe(true);
    expect(screen.getByRole('checkbox', { name: 'First checkbox' })).not.toBeChecked();
    expect(screen.getByRole('checkbox', { name: 'Second checkbox' })).toBeChecked();
    expect(screen.getByRole('switch', { name: 'Switch' })).not.toBeChecked();
  });

  it('opens the alert dialog with its question and both answers, and stays agent-ready', async () => {
    const { fixture } = await render(UiElements);
    const result = await act(fixture, { ref: 'Alert Dialog', action: 'setOpen', args: [true] });
    expect(result.ok, result.error?.message).toBe(true);
    const dialog = screen.getByRole('alertdialog', { name: 'Allow accessory to connect?' });
    expect(dialog).toHaveAccessibleDescription(
      'Do you want to allow the USB accessory to connect to this device and your data?',
    );
    expect(dialog).toHaveAttribute('data-size', 'sm');
    expect(screen.getByRole('button', { name: "Don't allow" })).toHaveAttribute('data-variant', 'outline');
    expect(screen.getByRole('button', { name: 'Allow' })).toHaveAttribute('data-variant', 'default');
    const ready = await checkAgentReady(bridge, fixture, 'ui-elements alert dialog');
    expect(ready.failures).toEqual([]);
  });

  it.for(["Don't allow", 'Allow'])('closes the alert dialog when an agent answers %s', async (answer) => {
    const { fixture } = await render(UiElements);
    const result = await act(fixture, { ref: 'Alert Dialog', action: 'press', args: [answer] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(screen.queryByRole('alertdialog')).toBeNull();
    expect(screen.getByRole('button', { name: 'Alert Dialog' })).not.toHaveAttribute('data-open');
  });

  it('opens the menu with its two labels and seven items, and deleting is marked for a person', async () => {
    const { fixture } = await render(UiElements);
    const result = await act(fixture, { ref: 'More actions', action: 'setOpen', args: [true] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(screen.getAllByRole('menuitem').map((item) => item.textContent?.trim())).toEqual(MENU_ITEMS);
    expect(screen.getByText('Quick Actions')).toBeVisible();
    expect(screen.getByText('Conversation')).toBeVisible();
    const remove = screen.getByRole('menuitem', { name: 'Delete Conversation' });
    expect(remove).toHaveAttribute('data-variant', 'destructive');
    expect(remove).toHaveAttribute('data-agent-confirm', 'Deletes the conversation');
    const ready = await checkAgentReady(bridge, fixture, 'ui-elements menu');
    expect(ready.failures).toEqual([]);
  });

  it.for(MENU_ITEMS)('closes the menu when an agent presses %s', async (item) => {
    const { fixture } = await render(UiElements);
    const result = await act(fixture, { ref: 'More actions', action: 'press', args: [item] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(screen.getByRole('button', { name: 'More actions' })).toHaveAttribute('aria-expanded', 'false');
  });
});

// jsdom has no layout: the sliders are moved by value and by keys, not by a drag.
import type { ComponentFixture } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { KitchenIsland } from './kitchen-island';

const bridge = probeBridge();

const SCENES = ['Cooking', 'Dining', 'Nightlight', 'Focus'];
const LEVELS = ['Brightness', 'Color Temp', 'Volume', 'Fade'];

async function act(fixture: ComponentFixture<unknown>, ...steps: { ref: string; action: string; args?: unknown[] }[]) {
  const result = await bridge.agent.act({ steps });
  fixture.detectChanges();
  await fixture.whenStable();
  return result;
}

const levels = () => LEVELS.map((name) => (screen.getByRole('slider', { name }) as HTMLInputElement).value);
const pressed = () => screen.getAllByRole('button', { pressed: true }).map((scene) => scene.textContent?.trim());

describe('KitchenIsland', () => {
  it('shows the light switched on, the cooking scene picked and its four levels', async () => {
    const { container } = await render(KitchenIsland);
    expect(screen.getByText('Kitchen Island')).toHaveAttribute('data-slot', 'card-title');
    expect(screen.getByText('Hue Color Ambient')).toHaveAttribute('data-slot', 'card-description');
    expect(screen.getByRole('switch', { name: 'Kitchen Island' })).toBeChecked();
    const group = screen.getByRole('group', { name: 'Scenes' });
    expect([...group.querySelectorAll('button')].map((scene) => [scene.textContent?.trim(), scene.getAttribute('data-variant')])).toEqual(
      SCENES.map((scene) => [scene, 'outline']),
    );
    expect(pressed()).toEqual(['Cooking']);
    expect(
      [...container.querySelectorAll('[data-slot="item"]')].map((row) => [
        row.querySelector('[data-slot="item-title"]')?.textContent?.trim(),
        row.querySelector('[data-slot="item-media"] svg')?.getAttribute('class')?.split(' ')[1],
      ]),
    ).toEqual([
      ['Brightness', 'lucide-sun'],
      ['Color Temp', 'lucide-thermometer'],
      ['Volume', 'lucide-volume-2'],
      ['Fade', 'lucide-timer'],
    ]);
    expect(levels()).toEqual(['90', '70', '30', '0']);
    expect(screen.getByRole('slider', { name: 'Brightness' })).toHaveAttribute('max', '100');
    expect(LEVELS.map((name) => screen.getByRole('slider', { name }).closest('[t0Slider]')?.classList.contains('w-full'))).toEqual([
      true,
      false,
      false,
      false,
    ]);
  });

  it('is agent-ready, with ten entries that each have a name of their own', async () => {
    const { fixture } = await render(KitchenIsland);
    const ready = await checkAgentReady(bridge, fixture, 'kitchen-island');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([10, 11]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label])).toEqual([
      ['switch', 'Kitchen Island'],
      ['toggle', 'Scenes'],
      ...SCENES.map((scene) => ['toggle', scene]),
      ...LEVELS.map((level) => ['slider', level]),
    ]);
  });

  it('sets every level to the preset of the scene an agent picks', async () => {
    const { fixture } = await render(KitchenIsland);
    const expected = { Dining: ['50', '40', '20', '60'], Nightlight: ['15', '20', '0', '80'], Focus: ['100', '85', '0', '0'] };
    for (const [scene, values] of Object.entries(expected)) {
      const result = await act(fixture, { ref: scene, action: 'setPressed', args: [true] });
      expect(result.ok, result.error?.message).toBe(true);
      expect(pressed()).toEqual([scene]);
      expect(levels()).toEqual(values);
    }
  });

  // Cooking stays pressed, so the bridge reports that pressing it off did not take.
  it.for([
    ['Focus', 'Fade', /^$/],
    ['Cooking', 'Brightness', /^setPressed on Cooking \(c\d+\) didn't take: it is still true\.$/],
  ] as const)('falls back to the cooking scene and its levels when %s is pressed off', async ([scene, moved, error]) => {
    const { fixture } = await render(KitchenIsland);
    await act(fixture, { ref: scene, action: 'setPressed', args: [true] }, { ref: moved, action: 'setValue', args: [[5]] });
    const result = await act(fixture, { ref: scene, action: 'setPressed', args: [false] });
    expect(result.ok).toBe(scene === 'Focus');
    expect(result.error?.message ?? '').toMatch(error);
    expect(pressed()).toEqual(['Cooking']);
    expect(levels()).toEqual(['90', '70', '30', '0']);
  });

  it('moves each level to the value an agent sets, through the change output', async () => {
    const { fixture } = await render(KitchenIsland);
    const result = await act(
      fixture,
      ...LEVELS.map((ref, index) => ({ ref, action: 'setValue', args: [[10 + index * 20]] })),
    );
    expect(result.ok, result.error?.message).toBe(true);
    expect(levels()).toEqual(['10', '30', '50', '70']);
    expect(pressed()).toEqual(['Cooking']);
  });

  it('moves a level one step on an arrow key', async () => {
    const { fixture } = await render(KitchenIsland);
    const volume = screen.getByRole('slider', { name: 'Volume' });
    volume.focus();
    volume.dispatchEvent(new KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(levels()).toEqual(['90', '70', '31', '0']);
  });

  it('disables every scene and level while an agent has the light off, and enables them on Space', async () => {
    const { fixture } = await render(KitchenIsland);
    const power = screen.getByRole('switch', { name: 'Kitchen Island' });
    const result = await act(fixture, { ref: 'Kitchen Island', action: 'setChecked', args: [false] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(power).not.toBeChecked();
    for (const scene of SCENES) expect(screen.getByRole('button', { name: scene })).toHaveAttribute('aria-disabled', 'true');
    for (const level of LEVELS) expect(screen.getByRole('slider', { name: level })).toBeDisabled();

    power.focus();
    await userEvent.keyboard(' ');
    fixture.detectChanges();
    expect(power).toBeChecked();
    for (const scene of SCENES) expect(screen.getByRole('button', { name: scene })).not.toHaveAttribute('aria-disabled');
    for (const level of LEVELS) expect(screen.getByRole('slider', { name: level })).toBeEnabled();
  });
});

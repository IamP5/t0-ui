// jsdom has no layout: the slider is moved by value and by keys, not by a drag, and the drawn height
// of the shade is read from its inline style, not measured.
import type { ComponentFixture } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { RollerShades } from './roller-shades';

const bridge = probeBridge();

async function act(fixture: ComponentFixture<unknown>, ...steps: { ref: string; action: string; args?: unknown[] }[]) {
  const result = await bridge.agent.act({ steps });
  fixture.detectChanges();
  await fixture.whenStable();
  return result;
}

const slider = () => screen.getByRole('slider', { name: 'Shade position' }) as HTMLInputElement;
const pressed = () => screen.getAllByRole('button', { pressed: true }).map((preset) => preset.textContent?.trim());
const shade = (container: Element) => (container.querySelector('.bg-muted-foreground') as HTMLElement).style.height;

describe('RollerShades', () => {
  it('shows the shade half down, the slider between Open and Close, and Half picked', async () => {
    const { container } = await render(RollerShades);
    expect(screen.getByText('Living Room')).toHaveAttribute('data-slot', 'card-title');
    expect(screen.getByText('Roller Shades')).toHaveAttribute('data-slot', 'card-description');
    expect(shade(container)).toBe('50%');
    expect(slider().value).toBe('50');
    expect(slider()).toHaveAttribute('max', '100');
    const ends = [...container.querySelectorAll('[data-slot="card-content"] span.uppercase')];
    expect(ends.map((end) => end.textContent?.trim())).toEqual(['Open', 'Close']);
    const group = screen.getByRole('group', { name: 'Shade presets' });
    expect([...group.querySelectorAll('button')].map((preset) => [preset.textContent?.trim(), preset.getAttribute('data-variant')])).toEqual([
      ['Open', 'outline'],
      ['Half', 'outline'],
      ['Closed', 'outline'],
    ]);
    expect(pressed()).toEqual(['Half']);
  });

  it('is agent-ready, with five controls that each have a name of their own', async () => {
    const { fixture } = await render(RollerShades);
    const ready = await checkAgentReady(bridge, fixture, 'roller-shades');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([5, 6]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label])).toEqual([
      ['slider', 'Shade position'],
      ['toggle', 'Shade presets'],
      ['toggle', 'Open'],
      ['toggle', 'Half'],
      ['toggle', 'Closed'],
    ]);
  });

  it.for([
    [5, 'Open'],
    [10, 'Open'],
    [11, 'Half'],
    [89, 'Half'],
    [90, 'Closed'],
    [100, 'Closed'],
  ] as const)('draws the shade at %i%% and picks %s when an agent moves the slider there', async ([position, preset]) => {
    const { fixture, container } = await render(RollerShades);
    const result = await act(fixture, { ref: 'Shade position', action: 'setValue', args: [[position]] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(slider().value).toBe(String(position));
    expect(shade(container)).toBe(`${position}%`);
    expect(pressed()).toEqual([preset]);
  });

  it.for([
    ['Open', 0],
    ['Closed', 100],
  ] as const)('moves the shade to the preset %s an agent presses, at %i%%', async ([preset, position]) => {
    const { fixture, container } = await render(RollerShades);
    const result = await act(fixture, { ref: preset, action: 'setPressed', args: [true] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(slider().value).toBe(String(position));
    expect(shade(container)).toBe(`${position}%`);
    expect(pressed()).toEqual([preset]);
  });

  it('moves back to half from another preset', async () => {
    const { fixture, container } = await render(RollerShades);
    await act(fixture, { ref: 'Closed', action: 'setPressed', args: [true] });
    const result = await act(fixture, { ref: 'Half', action: 'setPressed', args: [true] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(slider().value).toBe('50');
    expect(shade(container)).toBe('50%');
    expect(pressed()).toEqual(['Half']);
  });

  it('keeps the shade and the preset when an agent presses the picked preset off, and says so', async () => {
    const { fixture, container } = await render(RollerShades);
    const result = await act(fixture, { ref: 'Half', action: 'setPressed', args: [false] });
    expect(result.ok).toBe(false);
    expect(result.error?.message).toContain("didn't take");
    expect(shade(container)).toBe('50%');
    expect(pressed()).toEqual(['Half']);
  });

  it('closes the shade fully on End, and the preset follows', async () => {
    const { fixture, container } = await render(RollerShades);
    slider().focus();
    slider().dispatchEvent(new KeyboardEvent('keydown', { key: 'End', bubbles: true, cancelable: true }));
    fixture.detectChanges();
    await fixture.whenStable();
    expect(slider().value).toBe('100');
    expect(shade(container)).toBe('100%');
    expect(pressed()).toEqual(['Closed']);
  });
});

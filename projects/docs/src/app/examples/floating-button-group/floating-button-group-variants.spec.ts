// The demos of the floating button group page, as a reader sees them: each bar with its name and its
// buttons, the bar that comes and goes with the selection, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { FloatingButtonGroupDemo } from '../floating-button-group-demo';
import { FloatingButtonGroupControlsDemo } from './controls-demo';
import { FloatingButtonGroupIconsDemo } from './icons-demo';
import { FloatingButtonGroupVerticalDemo } from './vertical-demo';

// Every demo with the name of its bar and the names of the buttons in it.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, bar: string, buttons: readonly string[]])[] = [
  ['floating-button-group', FloatingButtonGroupDemo, 'Selected files', ['Archive', 'Delete', 'Clear the selection']],
  ['floating-button-group-icons', FloatingButtonGroupIconsDemo, 'Message', ['Reply', 'Star', 'Copy text', 'Copy link']],
  ['floating-button-group-controls', FloatingButtonGroupControlsDemo, 'Selected text', ['Paragraph', 'Bold', 'Italic', 'Underline', 'Comment']],
  ['floating-button-group-vertical', FloatingButtonGroupVerticalDemo, 'Zoom and position', ['Zoom in', 'Zoom out', 'Fit the map']],
];

const bar = () => screen.getByRole('toolbar', { hidden: true });
const nameOf = (button: Element) => button.getAttribute('aria-label') ?? button.textContent!.trim();

describe('floating button group demos', () => {
  it.each(DEMOS)('%s draws its bar with its name and its buttons', async (_key, demo, name, buttons) => {
    await render(demo);
    expect(bar().hidden).toBe(false);
    expect(bar().getAttribute('aria-label')).toBe(name);
    expect([...bar().querySelectorAll('button')].map(nameOf)).toEqual(buttons);
  });

  // One bridge for the file: it has no `destroy` and remembers what earlier tests removed.
  const bridge = probeBridge();

  it.each(DEMOS)('%s is agent-ready', async (key, demo) => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(demo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const result = await checkAgentReady(bridge, fixture, key);
      expect(result.failures.join('\n')).toBe('');
      expect(result.entries).toBeGreaterThan(0);
    } finally {
      fixture.destroy();
    }
  });

  it('shows the bar while files are selected, and keeps the last count on its way out', async () => {
    const user = userEvent.setup();
    const { container } = await render(FloatingButtonGroupDemo);
    const live = () => container.querySelector('[aria-live]')!.textContent;
    await user.click(screen.getByRole('checkbox', { name: 'Contract.pdf' }));
    expect(live()).toBe('2 selected');
    expect(bar().textContent).toContain('2 selected');
    await user.keyboard('{Escape}');
    await vi.waitFor(() => expect(bar().hidden).toBe(true));
    expect(live()).toBe('0 selected');
    expect(bar().textContent).toContain('2 selected');
    expect(document.activeElement).toBe(screen.getByRole('checkbox', { name: 'Contract.pdf' }));
  });

  it('removes the selected files, and leaves focus in the list', async () => {
    const user = userEvent.setup();
    const { container } = await render(FloatingButtonGroupDemo);
    await user.click(screen.getByRole('button', { name: 'Delete' }));
    await vi.waitFor(() => expect(bar().hidden).toBe(true));
    expect([...container.querySelectorAll('li')].map((file) => file.textContent!.trim())).toEqual(['Contract.pdf', 'Invoice May.pdf', 'Invoice June.pdf']);
    expect(document.activeElement).toBe(screen.getByRole('region', { name: 'Files' }));
  });

  it('hides the map controls with the switch', async () => {
    const user = userEvent.setup();
    await render(FloatingButtonGroupVerticalDemo);
    expect(bar().getAttribute('aria-orientation')).toBe('vertical');
    await user.click(screen.getByRole('switch', { name: 'Map controls' }));
    await vi.waitFor(() => expect(bar().hidden).toBe(true));
  });
});

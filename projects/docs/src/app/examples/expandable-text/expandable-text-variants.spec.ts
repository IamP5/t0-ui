// The demos of the expandable text page, as a reader sees them: each trigger with its labels, the
// lines that show, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { ExpandableTextDemo } from '../expandable-text-demo';
import { ExpandableTextIconDemo } from './icon-demo';
import { ExpandableTextLinesDemo } from './lines-demo';
import { ExpandableTextRichDemo } from './rich-demo';

// Every demo with its two labels and the lines it shows.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, more: string, less: string, lines: string])[] = [
  ['expandable-text', ExpandableTextDemo, 'Show more', 'Show less', '3'],
  ['expandable-text-lines', ExpandableTextLinesDemo, 'Show more', 'Show less', '2'],
  ['expandable-text-icon', ExpandableTextIconDemo, 'Show more notes', 'Show fewer notes', '3'],
  ['expandable-text-rich', ExpandableTextRichDemo, 'Show the whole description', 'Show less of the description', '3'],
];

describe('expandable text demos', () => {
  it.each(DEMOS)('%s opens and closes with a press', async (_key, demo, more, less, lines) => {
    const user = userEvent.setup();
    const { container } = await render(demo);
    expect(container.querySelector<HTMLElement>('[t0ExpandableText]')!.style.getPropertyValue('--expandable-text-lines')).toBe(lines);
    await user.click(screen.getByRole('button', { name: more }));
    expect(screen.getByRole('button', { name: less }).getAttribute('aria-expanded')).toBe('true');
    await user.click(screen.getByRole('button', { name: less }));
    expect(screen.getByRole('button', { name: more }).getAttribute('aria-expanded')).toBe('false');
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
});

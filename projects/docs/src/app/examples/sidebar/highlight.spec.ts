// The demo of the sidebar's highlight, as a reader uses it: the highlight is behind the button that was
// pressed last, with the mouse and from the keyboard, and the demo is clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { TestBed } from '@angular/core/testing';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { SidebarHighlightDemo } from './highlight-demo';

const button = (name: string) => screen.getByRole('button', { name });
/** The buttons a highlight is behind. */
const targets = (container: Element) => [...container.querySelectorAll('[data-highlight-target]')].map((element) => element.textContent?.trim());

describe('sidebar highlight demo', () => {
  it('moves the highlight to the button that is pressed, and into the sub menu', async () => {
    const user = userEvent.setup();
    const { container } = await render(SidebarHighlightDemo);
    expect(targets(container)).toEqual(['Inbox']);
    await user.click(button('Archive'));
    expect(targets(container)).toEqual(['Archive']);
    button('Drafts').focus();
    await user.keyboard('{Enter}');
    expect(targets(container)).toEqual(['Drafts']);
    await user.click(button('Receipts'));
    expect(targets(container)).toEqual(['Receipts']);
    expect(container.querySelector('main')!.textContent).toContain('Receipts');
  });

  it('follows the mouse and the focus in the second menu', async () => {
    const user = userEvent.setup();
    const { container } = await render(SidebarHighlightDemo);
    await user.hover(screen.getByRole('link', { name: 'Roadmap' }));
    expect(targets(container)).toEqual(['Inbox', 'Roadmap']);
    await user.unhover(screen.getByRole('link', { name: 'Roadmap' }));
    screen.getByRole('link', { name: 'Design Engineering' }).focus();
    expect(targets(container)).toEqual(['Inbox', 'Design Engineering']);
  });

  it('opens and closes the sub menu', async () => {
    const user = userEvent.setup();
    await render(SidebarHighlightDemo);
    await user.click(button('Folders'));
    await settle();
    expect(screen.queryByRole('button', { name: 'Invoices' })).toBeNull();
    await user.click(button('Folders'));
    await settle();
    expect(button('Invoices')).toBeTruthy();
  });

  it('is agent-ready', async () => {
    TestBed.resetTestingModule();
    const fixture = TestBed.createComponent(SidebarHighlightDemo);
    fixture.detectChanges();
    await fixture.whenStable();
    try {
      const result = await checkAgentReady(probeBridge(), fixture, 'sidebar-highlight');
      expect(result.failures.join('\n')).toBe('');
      expect(result.entries).toBeGreaterThan(0);
    } finally {
      fixture.destroy();
    }
  });
});

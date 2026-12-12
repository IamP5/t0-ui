import '../../testing/jsdom';
import { Component } from '@angular/core';
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { Toaster, toast } from '@/components/ui/toast/toast';
import { ToastDemo } from './toast-demo';
import { ToastLab } from './toast-lab';

// The toast page renders the demo and the lab together, and the demo's toasts show in the app's
// toaster, which the shell mounts. jsdom has no layout, so this compares the placement classes of the
// two regions: it shows they are not placed in the same corner, not that the toasts are visible or
// how they stack.
const placement = (element: HTMLElement) =>
  element.className
    .split(/\s+/)
    .filter((token) => /^(?:[a-z-]+:)?(?:inset-x|top|bottom|left|right)-/.test(token))
    .sort();

@Component({ imports: [ToastDemo, ToastLab, Toaster], template: '<docs-toast-demo /><docs-toast-lab /><div t0Toaster></div>' })
class ToastPage {}

describe('toast demo and lab on one page', () => {
  it('places the lab toasts away from the demo toasts, and names both regions', async () => {
    await render(ToastPage);
    await userEvent.setup().click(screen.getByRole('button', { name: 'Show Toast' }));

    const demo = await screen.findByRole('region', { name: 'Notifications' });
    const lab = screen.getByRole('region', { name: 'Lab messages' });
    expect(placement(lab)).not.toEqual(placement(demo));
    toast.dismiss();
  });
});

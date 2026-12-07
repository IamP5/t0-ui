// jsdom opens no file picker and applies no stylesheet. A click on the hidden file input stands in
// for the picker, and userEvent.upload for a person choosing a file in it. Not covered: the system
// picker itself, its filter by type, and the square drawn by aspect-square.
import { render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { settle } from '@ui-sdk/core/testing';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { CoverArt } from './cover-art';

const bridge = probeBridge();

const text = (element: Element | null | undefined) => element?.textContent?.replace(/\s+/g, ' ').trim();

const fileInput = () => document.querySelector<HTMLInputElement>('input[type="file"]')!;

/** The files the card holds, as an agent reads them. */
const chosen = () =>
  (agentEntries(bridge.agent).find((entry) => entry.component === 'file-input')?.['value'] as File[]).map(
    (file) => file.name,
  );

const pickerOpens = () => {
  let opened = 0;
  fileInput().addEventListener('click', (event) => {
    event.preventDefault();
    opened += 1;
  });
  return () => opened;
};

describe('CoverArt', () => {
  it('shows the label, the empty artwork square, the upload button and the requirements', async () => {
    const { container } = await render(CoverArt);
    const square = screen.getByRole('button', { name: 'Cover Art' });
    expect(square.closest('[data-slot="item"]')).toHaveAttribute('data-variant', 'outline');
    expect(square.querySelector('svg')).toHaveAttribute('aria-hidden', 'true');
    expect(square.querySelector('svg')).toHaveClass('size-10', 'text-muted-foreground/50');
    expect(screen.getByText('Cover Art')).toHaveAttribute('data-slot', 'label');
    const upload = screen.getByRole('button', { name: 'Upload Artwork' });
    expect(upload).toHaveAttribute('data-variant', 'secondary');
    expect(upload).toHaveClass('w-full');
    const description = container.querySelector('[data-slot="card-description"]');
    expect(text(description)).toBe('Minimum 3000 × 3000px JPEG or PNG only');
    expect(description?.querySelector('br')).not.toBeNull();
    expect(fileInput()).toHaveAttribute('accept', 'image/jpeg,image/png');
  });

  it('is agent-ready: the file input and the upload button', async () => {
    const { fixture } = await render(CoverArt);
    const ready = await checkAgentReady(bridge, fixture, 'cover-art');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([2, 6]);
    expect(agentEntries(bridge.agent).map((entry) => [entry.component, entry.label])).toEqual([
      ['file-input', 'Cover art file'],
      ['button', 'Upload Artwork'],
    ]);
  });

  it.for(['Upload Artwork', 'Cover Art'])('opens the file picker when a person clicks %s', async (name) => {
    const user = userEvent.setup();
    await render(CoverArt);
    const opened = pickerOpens();
    await user.click(screen.getByRole('button', { name }));
    expect(opened()).toBe(1);
  });

  it('opens the file picker when an agent presses Upload Artwork', async () => {
    await render(CoverArt);
    const opened = pickerOpens();
    const result = await bridge.agent.act({ steps: [{ ref: 'Upload Artwork', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
    expect(opened()).toBe(1);
  });

  it('holds a PNG a person chooses, and leaves out a file that is not JPEG or PNG', async () => {
    const user = userEvent.setup({ applyAccept: false, pointerEventsCheck: 0 });
    await render(CoverArt);
    await user.upload(fileInput(), new File(['x'], 'notes.txt', { type: 'text/plain' }));
    await settle();
    expect(chosen()).toEqual([]);
    await user.upload(fileInput(), new File(['png'], 'horizons.png', { type: 'image/png' }));
    await settle();
    expect(chosen()).toEqual(['horizons.png']);
  });
});

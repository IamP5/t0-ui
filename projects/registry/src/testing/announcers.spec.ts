// The harness removes ui-sdk's live regions between mounts and between tests. See testing/announcers.ts.
// This file sits under src because `ng test registry` finds specs only there.
import { render, waitFor } from '@testing-library/angular';
import { announce } from '@ui-sdk/core';
import { onTestFinished } from 'vitest';
import { Toaster, createToaster } from '@/components/ui/toast/toast';
import { removeAnnouncers } from '../../testing/announcers';
import { mount, unmount } from '../../testing/mount';

const TOASTER = '<div t0Toaster [toaster]="queue"></div>';
const announcers = () => [...document.querySelectorAll('[data-ui-sdk-announcer]')];

describe('ui-sdk announcers in the test harness', () => {
  afterEach(() => unmount());

  it('gives the second of two mounts no announcer from the first, and its own still announce', async () => {
    await mount(TOASTER, [Toaster], { queue: createToaster() });
    const first = announcers();
    expect(first.map((announcer) => announcer.getAttribute('role'))).toEqual(['status', 'alert']);

    const queue = createToaster();
    const { root } = await mount(TOASTER, [Toaster], { queue });
    expect(first.filter((announcer) => announcer.isConnected)).toEqual([]);
    const second = announcers();
    expect(second).toHaveLength(2);
    for (const announcer of second) expect(root.compareDocumentPosition(announcer) & Node.DOCUMENT_POSITION_FOLLOWING).toBeTruthy();

    queue.error('Upload failed');
    await waitFor(() => expect(document.querySelector('[role="alert"][data-ui-sdk-announcer]')).toHaveTextContent('Upload failed'));
  });

  it('renders a Toaster without mount(), as a Testing Library spec does', async () => {
    await render(TOASTER, { imports: [Toaster], componentProperties: { queue: createToaster() } });
    expect(announcers()).toHaveLength(2);
  });

  it('starts the next test with no announcer on the page', () => {
    expect(announcers()).toEqual([]);
  });

  // A listbox's typeahead announces the matches on a timer, which can fire after its test and its
  // file are done, so the region turns up on the page before the next test begins.
  it('announces once the test is over, as a typeahead timer does', () => {
    onTestFinished(() => announce('3 results'));
  });

  it('starts the next test with no announcer, though one arrived after the last test ended', () => {
    expect(announcers()).toEqual([]);
  });

  it('leaves alone a status and an alert that the fixture rendered', async () => {
    const { root } = await mount('<p role="status">Saved</p><p role="alert">Failed</p>');
    removeAnnouncers();
    expect([...root.querySelectorAll('[role]')].map((element) => element.textContent)).toEqual(['Saved', 'Failed']);
  });
});

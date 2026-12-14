// The demos of the file dropzone page, as a reader sees them: each trigger and file by name, what a
// refused file says, and each demo clean through ui-sdk's bridge (K5).
import '../../../testing/jsdom';
import { type Type } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { fireEvent, render, screen } from '@testing-library/angular';
import userEvent from '@testing-library/user-event';
import { checkAgentReady, probeBridge } from '../../../../../registry/testing/agent';
import { FileDropzoneDemo } from '../file-dropzone-demo';
import { FileDropzoneButtonDemo } from './button-demo';
import { FileDropzoneDisabledDemo } from './disabled-demo';
import { FileDropzoneLimitsDemo } from './limits-demo';
import { FileDropzoneUploadDemo } from './upload-demo';

// Every demo with the text of its trigger and the title of each of its files.
const DEMOS: readonly (readonly [key: string, demo: Type<unknown>, trigger: string | null, files: readonly string[]])[] = [
  ['file-dropzone', FileDropzoneDemo, 'Choose files', ['report.pdf']],
  ['file-dropzone-limits', FileDropzoneLimitsDemo, 'Choose photos', []],
  ['file-dropzone-upload', FileDropzoneUploadDemo, null, ['contract.pdf', 'interview.mp4', 'backup.zip']],
  ['file-dropzone-button', FileDropzoneButtonDemo, 'Attach a PDF', ['terms.pdf']],
  ['file-dropzone-disabled', FileDropzoneDisabledDemo, 'Choose files', []],
];

const textOf = (container: Element, slot: string) => [...container.querySelectorAll(`[data-slot="${slot}"]`)].map((element) => element.textContent!.trim());

describe('file dropzone demos', () => {
  it.each(DEMOS)('%s draws its trigger and its files by name', async (_key, demo, trigger, files) => {
    const { container, queryAllByRole } = await render(demo);
    expect(textOf(container, 'file-input-trigger')).toEqual(trigger ? [trigger] : []);
    expect(textOf(container, 'attachment-title')).toEqual(files);
    expect(queryAllByRole('listitem')).toHaveLength(files.length);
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

  it('removes a file with its button', async () => {
    const user = userEvent.setup();
    const { queryAllByRole } = await render(FileDropzoneDemo);
    await user.click(screen.getByRole('button', { name: 'Remove report.pdf' }));
    await vi.waitFor(() => expect(queryAllByRole('listitem')).toHaveLength(0));
  });

  it('says why each refused file was left out', async () => {
    const { container, fixture } = await render(FileDropzoneLimitsDemo);
    const file = new File(['text'], 'notes.txt', { type: 'text/plain' });
    fireEvent.drop(container.querySelector('[data-slot="file-input-dropzone"]')!, {
      dataTransfer: { files: [file], items: [{ kind: 'file', type: file.type, getAsFile: () => file }], types: ['Files'] },
    });
    await fixture.whenStable();
    expect(textOf(container, 'field-error')).toEqual(['notes.txt is not a photo.']);
  });

  it('shows the state of each upload', async () => {
    const { container } = await render(FileDropzoneUploadDemo);
    expect([...container.querySelectorAll('[data-slot="attachment"]')].map((one) => one.getAttribute('data-state'))).toEqual(['done', 'uploading', 'error']);
  });
});

// The file-upload-01 block: an upload moves on its timer to its end, a failed one can start again, and a file that is
// too large is refused in words. Nothing goes over the network.
// Not covered: a drop and a paste, which verification/motion/file-dropzone.test.ts does in a browser.
import { render, screen } from '@testing-library/angular';
import { checkAgentReady, probeBridge } from '../../../testing/agent';
import { FileUpload01 } from './index';

const bridge = probeBridge();

afterEach(() => vi.useRealTimers());

const open = async () => {
  vi.useFakeTimers({ toFake: ['setTimeout', 'clearTimeout'] });
  const { container, fixture } = await render(FileUpload01);
  await fixture.whenStable();
  const pass = async (ms: number) => {
    await vi.advanceTimersByTimeAsync(ms);
    await fixture.whenStable();
  };
  const choose = async (file: File) => {
    const input = container.querySelector<HTMLInputElement>('input[type=file]')!;
    Object.defineProperty(input, 'files', { configurable: true, value: [file] });
    input.dispatchEvent(new Event('change', { bubbles: true }));
    await fixture.whenStable();
  };
  return { fixture, pass, choose };
};

describe('FileUpload01', () => {
  it('moves an upload to its end, and stops its timer there', async () => {
    const { pass } = await open();
    const bar = screen.getByRole('progressbar', { name: 'Upload of Floor plan.pdf' });
    expect(bar.getAttribute('aria-valuenow')).toBe('40');
    await pass(400);
    expect(bar.getAttribute('aria-valuenow')).toBe('53');
    expect(screen.getByText('1 of 3 uploaded')).toBeTruthy();
    await pass(4000);
    expect(screen.queryByRole('progressbar')).toBeNull();
    expect(screen.getByText('2 of 3 uploaded')).toBeTruthy();
    expect(vi.getTimerCount()).toBe(0);
  });

  it('starts a failed upload again, and keeps focus in its row', async () => {
    const { fixture, pass } = await open();
    const retry = screen.getByRole('button', { name: 'Retry Inventory.csv' });
    retry.click();
    await fixture.whenStable();
    expect(screen.queryByRole('button', { name: 'Retry Inventory.csv' })).toBeNull();
    expect(document.activeElement?.closest('li')?.textContent).toContain('Inventory.csv');
    await pass(6000);
    expect(screen.getByText('3 of 3 uploaded')).toBeTruthy();
  });

  it('uploads a new file, and says why it refuses one', async () => {
    const { choose } = await open();
    await choose(new File(['a'], 'Notes.txt'));
    expect(screen.getByRole('progressbar', { name: 'Upload of Notes.txt' }).getAttribute('aria-valuenow')).toBe('0');

    const film = new File(['a'], 'Film.mov');
    Object.defineProperty(film, 'size', { value: 26_000_000 });
    await choose(film);
    // Between the zone and the uploads, where the file was dropped.
    const why = screen.getByText('Film.mov is larger than 25 MB.');
    expect(why.compareDocumentPosition(screen.getByRole('list', { name: 'Uploads' }))).toBe(Node.DOCUMENT_POSITION_FOLLOWING);
    expect(screen.queryByRole('progressbar', { name: 'Upload of Film.mov' })).toBeNull();
  });

  it('is agent-ready', async () => {
    const { fixture } = await open();
    expect((await checkAgentReady(bridge, fixture, 'file-upload-01')).failures).toEqual([]);
  });
});

import { render, screen } from '@testing-library/angular';
import { agentEntries, checkAgentReady, probeBridge } from '../../../../testing/agent';
import { FileUpload } from './file-upload';

const bridge = probeBridge();

describe('FileUpload', () => {
  it('shows the header, the drop area with its decorative icon, and the browse button', async () => {
    const { container } = await render(FileUpload);
    expect(screen.getByText('File Upload')).toBeVisible();
    expect(screen.getByText('Drag and drop or browse')).toBeVisible();
    expect(screen.getByText('Upload files')).toBeVisible();
    expect(screen.getByText('PNG, JPG, PDF up to 10MB')).toBeVisible();
    expect(container.querySelector('[data-slot="empty-icon"][data-variant="icon"] svg')).toHaveAttribute('aria-hidden', 'true');
    expect(screen.getByRole('button', { name: 'Browse Files' })).toBeVisible();
  });

  it('is agent-ready', async () => {
    const { fixture } = await render(FileUpload);
    const ready = await checkAgentReady(bridge, fixture, 'file-upload');
    expect(ready.failures).toEqual([]);
    expect([ready.entries, ready.probes]).toEqual([1, 1]);
    expect(agentEntries(bridge.agent).map((entry) => entry.label)).toEqual(['Browse Files']);
  });

  it('lets an agent press the browse button by its text', async () => {
    await render(FileUpload);
    const result = await bridge.agent.act({ steps: [{ ref: 'Browse Files', action: 'press' }] });
    expect(result.ok, result.error?.message).toBe(true);
  });
});

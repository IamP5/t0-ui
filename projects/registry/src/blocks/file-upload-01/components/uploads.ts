import { afterRenderEffect, computed, signal } from '@angular/core';

export interface Upload {
  readonly file: File;
  readonly state: 'uploading' | 'done' | 'error';
  /** From 0 to 100. */
  readonly progress: number;
}

const TICK_MS = 400;

/**
 * The uploads of a list of files, as signals. Call it in an injection context. Nothing is sent: a timer moves the
 * progress. Replace `tick` with the progress events of your request, and set `error` when the request fails.
 */
export function simulateUploads(start: readonly Upload[]) {
  const uploads = signal(start);
  const files = computed(() => uploads().map(({ file }) => file));
  const busy = computed(() => uploads().some(({ state }) => state === 'uploading'));

  // An upload at 100 is done one step later, so the bar gets to its end first.
  const tick = () =>
    uploads.update((all) =>
      all.map((upload) => {
        if (upload.state !== 'uploading') return upload;
        return upload.progress === 100 ? { ...upload, state: 'done' } : { ...upload, progress: Math.min(100, upload.progress + 13) };
      }),
    );

  // Runs in the browser only, and stops when nothing uploads.
  afterRenderEffect((onCleanup) => {
    if (!busy()) return;
    const step = () => {
      tick();
      timer = setTimeout(step, TICK_MS);
    };
    let timer = setTimeout(step, TICK_MS);
    onCleanup(() => clearTimeout(timer));
  });

  return {
    uploads: uploads.asReadonly(),
    files,
    /** Keeps the uploads of the files that stay, and starts one for each new file. */
    setFiles(next: readonly File[]): void {
      uploads.update((all) => next.map((file) => all.find((upload) => upload.file === file) ?? { file, state: 'uploading', progress: 0 }));
    },
    retry(file: File): void {
      uploads.update((all) => all.map((upload) => (upload.file === file ? { file, state: 'uploading', progress: 0 } : upload)));
    },
  };
}

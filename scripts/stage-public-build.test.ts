import { describe, expect, it } from 'vitest';
import { filesToAdd, hashedName, isContentHashed, refusal, relinked, summary, unhashedStylesheets, type BuildFiles } from './stage-public-build';

const files = (...paths: string[]): BuildFiles => new Map(paths.map((path) => [path, path.length]));

describe('the files a staged build takes from earlier builds', () => {
  it('counts the names the build gives a hashed file, and no other', () => {
    const hashed = ['main-MZYKCPVI.js', 'styles-VOYNQZBI.css', 'content-4K2N0QXZ.css', 'chunk-DmVgvWZ8.js', 'chunk-woXpYk--.js', 'chunk-yi_LIUJX.js', 'media/geist-latin-wght-normal-T72VVCUW.woff2'];
    const plain = [
      'index.html',
      'llms.txt',
      'favicon.ico',
      'main.js',
      'styles.css',
      'content.css',
      'chunk-polyfill.css',
      'main-polyfill.js',
      'chunk-DmVgvWZ8.js.map',
      'r/chunk-DmVgvWZ8.js',
      'r/button.json',
      'r/main-MZYKCPVI.js',
      'images/landing-dark.png',
      'media/font.woff2',
      'media/sub/geist-T72VVCUW.woff2',
    ];
    expect(hashed.filter((path) => !isContentHashed(path))).toEqual([]);
    expect(plain.filter(isContentHashed)).toEqual([]);
  });

  it('adds each hashed file the new build lacks, once, from the first build that has it', () => {
    const next = files('index.html', 'main-AAAAAAAA.js', 'chunk-shared_0.js', 'llms.txt');
    const older = files('index.html', 'main-BBBBBBBB.js', 'chunk-shared_0.js', 'chunk-old____1.js', 'llms.txt', 'r/button.json');
    const oldest = files('index.html', 'main-CCCCCCCC.js', 'chunk-old____1.js', 'chunk-old____2.js', 'media/font-ABCDEFGH.woff2');
    const added = filesToAdd(next, [
      { name: 'older', files: older },
      { name: 'oldest', files: oldest },
    ]);
    expect(added.map((file) => `${file.from} ${file.path}`)).toEqual([
      'older main-BBBBBBBB.js',
      'older chunk-old____1.js',
      'oldest main-CCCCCCCC.js',
      'oldest chunk-old____2.js',
      'oldest media/font-ABCDEFGH.woff2',
    ]);
    expect(summary(['older', 'oldest'], added)).toEqual([
      `older: added 2 file(s), ${'main-BBBBBBBB.js'.length + 'chunk-old____1.js'.length} bytes`,
      `oldest: added 3 file(s), ${'main-CCCCCCCC.js'.length + 'chunk-old____2.js'.length + 'media/font-ABCDEFGH.woff2'.length} bytes`,
    ]);
  });

  it('adds nothing from a build with the same files, and says so', () => {
    const next = files('index.html', 'main-AAAAAAAA.js');
    expect(summary(['same'], filesToAdd(next, [{ name: 'same', files: next }]))).toEqual(['same: added 0 file(s), 0 bytes']);
  });

  // The two links and the <noscript> copy are what the build writes for a stylesheet: see dist/docs/browser/index.html.
  const link = (name: string) => `<link rel="stylesheet" href="${name}" media="print" data-beasties-media="all"><noscript><link rel="stylesheet" href="${name}"></noscript>`;
  const index = (...names: string[]) => `<head><link rel="icon" href="favicon.ico">${link(names[0]!)}</head><body>${names.slice(1).map(link).join('')}<app-root></app-root><script src="main-AAAAAAAA.js"></script></body>`;

  it('finds the stylesheets index.html links with no hash, and none in a staging folder', () => {
    expect(unhashedStylesheets(index('styles-VOYNQZBI.css', 'content.css'))).toEqual(['content.css']);
    expect(unhashedStylesheets(index('styles-VOYNQZBI.css'))).toEqual([]);
    expect(unhashedStylesheets(index('styles-VOYNQZBI.css', 'content-4K2N0QXZ.css'))).toEqual([]);
    expect(unhashedStylesheets(index('styles-VOYNQZBI.css', 'https://example.com/a.css', 'media/a.css'))).toEqual([]);
  });

  it('names a stylesheet by its content, with a name that counts as hashed', () => {
    const [one, same, other] = [hashedName('content.css', Buffer.from('a{}')), hashedName('content.css', Buffer.from('a{}')), hashedName('content.css', Buffer.from('b{}'))];
    expect(one).toMatch(/^content-[A-Z0-9]{8}\.css$/);
    expect(isContentHashed(one)).toBe(true);
    expect(same).toBe(one);
    expect(other).not.toBe(one);
  });

  it('points every link of a renamed stylesheet at its new name, and leaves the others', () => {
    const html = relinked(index('styles-VOYNQZBI.css', 'content.css'), new Map([['content.css', 'content-4K2N0QXZ.css']]));
    expect(html).toBe(index('styles-VOYNQZBI.css', 'content-4K2N0QXZ.css'));
    expect(html).toContain('href="favicon.ico"');
  });

  it('refuses a staging folder that holds files, or that is inside a build it reads', () => {
    expect(refusal('/b/new', ['/b/old'], '/b/out', 'files')).toBe('--out /b/out exists and is not empty.');
    expect(refusal('/b/new', ['/b/old'], '/b/new', 'nothing')).toBe('--out /b/new is inside /b/new.');
    expect(refusal('/b/new', ['/b/old'], '/b/old/staged', 'nothing')).toBe('--out /b/old/staged is inside /b/old.');
    expect(refusal('/b/new', ['/b/old'], '/b/new-staged', 'nothing')).toBeUndefined();
  });
});

// The checks of scripts/stylesheets.ts, each on a stylesheet or a page that breaks it.
// scripts/initial-chunk.test.ts runs them on the docs build.
import { describe, expect, it } from 'vitest';

import { classSelectors, CONTENT_LIMIT, linkProblem, sizeProblem, stylesheetLinks, supersetProblem } from './stylesheets';

// What the build writes for a stylesheet: the link, and a copy in a <noscript>.
const link = (name: string) => `<link rel="stylesheet" href="${name}" media="print" data-beasties-media="all"><noscript><link rel="stylesheet" href="${name}"></noscript>`;
const page = (head: string[], body: string[]) => `<head><link rel="icon" href="favicon.ico">${head.map(link).join('')}</head><body>${body.map(link).join('')}<app-root></app-root></body>`;

describe('the order of the stylesheets in index.html', () => {
  it('passes when the content sheet follows the shell sheet, under the name of the build or of the staging folder', () => {
    expect(stylesheetLinks(page(['styles-LWQPBST2.css'], ['content.css']))).toEqual(['styles-LWQPBST2.css', 'content.css']);
    expect(linkProblem(page(['styles-LWQPBST2.css'], ['content.css']))).toBeUndefined();
    expect(linkProblem(page(['styles-LWQPBST2.css'], ['content-4K2N0QXZ.css']))).toBeUndefined();
  });

  it('catches a content link in <head>, where the build puts its own link after it', () => {
    expect(linkProblem(page(['content.css', 'styles-LWQPBST2.css'], []))).toContain('index.html links content.css, then styles-LWQPBST2.css.');
  });

  it('catches a page with no content link, or with a third stylesheet', () => {
    expect(linkProblem(page(['styles-LWQPBST2.css'], []))).toContain('index.html links styles-LWQPBST2.css.');
    expect(linkProblem(page(['styles-LWQPBST2.css'], ['content.css', 'more.css']))).toContain('then more.css');
  });
});

describe('the classes of the shell sheet', () => {
  const content = '@layer utilities{.flex{display:flex}.md\\:flex{@media (width>=48rem){display:flex}}.p-\\[3px\\]{padding:3px}}.dark .dialog-ring{color:red}';

  it('reads a class as the markup writes it', () => {
    expect([...classSelectors(content)].sort()).toEqual(['dark', 'dialog-ring', 'flex', 'md:flex', 'p-[3px]']);
  });

  it('passes when the content sheet has a rule for each', () => {
    expect(supersetProblem('.flex{display:flex}.md\\:flex{display:flex}', content)).toBeUndefined();
  });

  it('catches a class the content sheet has no rule for', () => {
    expect(supersetProblem('.flex{display:flex}.p-\\[1234px\\]{padding:1234px}', content)).toContain('1 class(es) have a rule in the shell sheet and none in the content sheet: p-[1234px].');
  });
});

describe('the size of the content sheet', () => {
  // Every page downloads the sheet, so a raise is a decision. Change the number here together with
  // the reason in the comment of CONTENT_LIMIT.
  it('has a limit of 640,000 bytes', () => {
    expect(CONTENT_LIMIT).toBe(640_000);
  });

  it('passes at the limit and fails one byte over it', () => {
    expect(sizeProblem('a'.repeat(CONTENT_LIMIT))).toBeUndefined();
    expect(sizeProblem('a'.repeat(CONTENT_LIMIT + 1))).toContain(`${CONTENT_LIMIT + 1} bytes, over the limit of ${CONTENT_LIMIT}`);
  });
});

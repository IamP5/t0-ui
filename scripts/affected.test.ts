// What scripts/affected.ts selects for a change, on the repo as it is.
import { globSync, readFileSync } from 'node:fs';
import { dirname, join, posix, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { beforeAll, describe, expect, it } from 'vitest';

import { githubOutput, loadRepo, narrow, plan, planAll, shards, type Plan, type Repo } from './affected';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MOTION = 'verification/motion';
const UI = 'projects/registry/src/ui';

let repo: Repo;
beforeAll(() => {
  repo = loadRepo(ROOT);
});

const selected = (result: Plan) => [...result.motion.ci, ...result.motion.agent];
const nothing = (result: Plan) => {
  expect(result.everything).toBeUndefined();
  expect(selected(result)).toEqual([]);
  expect(result.registrySpecs).toEqual([]);
  expect([result.docs, result.layout, result.build]).toEqual([false, false, false]);
  expect(result.previews).toEqual([]);
};

describe('a path that every test may read', () => {
  it.each(['pnpm-lock.yaml', 'tsconfig.json', 'projects/registry/src/styles/style-nova.css', 'a-folder-no-rule-knows/notes.txt', 'scripts/style-transform.ts'])(
    '%s runs everything, and the plan says all in every field',
    (path) => {
      const result = plan([path, `${UI}/gauge/gauge.ts`], repo);
      expect(result.everything).toContain(path);
      expect(result.motion.ci).toEqual([...repo.motion.keys()]);
      expect(result.motion.agent).toEqual([]);
      expect(result.registrySpecs).toHaveLength(repo.registrySpecs.length);
      expect(result.previews).toBe('all');
      expect([result.docs, result.layout, result.build]).toEqual([true, true, true]);
      expect(result.components).toEqual(['gauge']);
    },
  );
});

describe('a shared file that names its parts', () => {
  const NOVA = 'projects/registry/src/styles/style-nova.css';
  const ICONS = 'projects/registry/icon-map.json';
  const after = (path: string, change: (text: string) => string) => {
    const text = readFileSync(join(ROOT, path), 'utf8');
    expect(change(text)).not.toBe(text);
    return plan(narrow([path], repo, () => [text, change(text)]), repo);
  };

  it('a rule of a style file stands for the parts that write its name', () => {
    const result = after(NOVA, (css) => css.replace('.cn-accordion-item {', '.cn-accordion-item {\n    @apply px-9;'));
    expect(result.everything).toBeUndefined();
    expect(result.components).toContain('accordion');
    expect(result.components).not.toContain('gauge');
    expect(result.motion.ci).toContain(`${MOTION}/accordion.test.ts`);
    expect(result.build).toBe(true);
  });

  it('a style file runs everything when a rule with no name changed, or when it is new', () => {
    expect(after(NOVA, (css) => `${css}\n:root { --radius: 1px; }\n`).everything).toContain(NOVA);
    expect(plan(narrow([NOVA], repo, () => [undefined, '.cn-a { color: red; }']), repo).everything).toContain(NOVA);
  });

  it('a row of icon-map.json stands for its file, and any other field for everything', () => {
    const edit = (change: (map: Record<string, unknown>) => void) => (text: string) => {
      const map = JSON.parse(text) as Record<string, unknown>;
      change(map);
      return JSON.stringify(map);
    };
    const row = after(ICONS, edit((map) => void delete (map['uses'] as Record<string, unknown>)['ui/accordion/accordion.ts']));
    expect([row.everything, row.components]).toEqual([undefined, ['accordion']]);
    expect(after(ICONS, edit((map) => void (map['version'] = '0'))).everything).toContain(ICONS);
  });

  it('a fragment of a generator run by hand reaches no browser test on its own', () => {
    const result = plan(['projects/registry/style-additions/treemap.json', 'projects/registry/icon-additions/hero-01.json'], repo);
    expect([result.everything, result.build, selected(result)]).toEqual([undefined, true, []]);
  });
});

describe('prose', () => {
  it('selects nothing', () => nothing(plan(['AGENTS.md', 'docs/notes.md', '.agents/skills/x/SKILL.md', 'vercel.json'], repo)));
  it('a script that no browser or Angular test imports selects nothing', () => nothing(plan(['scripts/motion-census.ts'], repo)));
});

describe('the static rules', () => {
  it.each(['verification/class-tokens/check.ts', 'verification/text-contrast/findings/rhea/button.json', 'scripts/verify.ts', 'scripts/conventions.ts'])(
    'a change of %s runs the job that runs them, and no browser test',
    (path) => {
      const result = plan([path], repo);
      expect(result.build).toBe(true);
      expect([result.everything, result.motion.ci, result.previews]).toEqual([undefined, [], []]);
    },
  );
});

describe('motion tests', () => {
  it('every motion test builds a page that is there', () => {
    expect(repo.motion.size).toBeGreaterThan(100);
    for (const [test, pages] of repo.motion) {
      expect(pages.length, test).toBeGreaterThan(0);
      for (const page of pages) expect(repo.files.has(page), `${test} builds ${page}`).toBe(true);
    }
  });

  it('a button change runs the tests that draw the button in CI, and leaves the ones that reach it through other parts to the agent', () => {
    const result = plan([`${UI}/button/button.ts`], repo);
    expect(result.motion.ci).toContain(`${MOTION}/button.test.ts`);
    // card-stack compiles a demo that draws a button into its CSS, and neither it nor its page imports the button.
    expect(result.motion.agent).toContain(`${MOTION}/card-stack.test.ts`);
    expect(result.motion.ci.filter((test) => result.motion.agent.includes(test))).toEqual([]);
    expect(result.components).toEqual(['button']);
  });

  it('a leaf component selects its own test and no other', () => {
    const result = plan([`${UI}/countdown/countdown.ts`], repo);
    expect(result.motion.ci).toEqual([`${MOTION}/countdown.test.ts`]);
    expect(result.motion.agent).toEqual([]);
    expect(result.previews).toEqual(['countdown']);
  });

  it('a lib file selects every test that reaches it, most of them for the agent', () => {
    const result = plan(['projects/registry/src/lib/motion-policy.ts'], repo);
    expect(result.motion.ci).toContain(`${MOTION}/policy.test.ts`);
    expect(result.motion.agent).toContain(`${MOTION}/accordion.test.ts`);
    expect(result.motion.agent).not.toContain(`${MOTION}/policy.test.ts`);
  });

  it('a page or the test itself selects that test in CI', () => {
    expect(plan([`${MOTION}/pages/countdown.ts`], repo).motion.ci).toEqual([`${MOTION}/countdown.test.ts`]);
    expect(plan([`${MOTION}/countdown.test.ts`], repo).motion.ci).toEqual([`${MOTION}/countdown.test.ts`]);
  });

  it('the harness runs every motion test in CI', () => {
    expect(plan([`${MOTION}/harness.ts`], repo).motion.ci).toEqual([...repo.motion.keys()]);
  });

  it('a component a test only compiles into its CSS selects that test', () => {
    // auth-blocks lists label among the sources of its CSS, and its page imports no label.
    expect(selected(plan([`${UI}/label/label.ts`], repo))).toContain(`${MOTION}/auth-blocks.test.ts`);
  });

  it('the class sources every page compiles reach every test', () => {
    expect(selected(plan(['projects/registry/src/lib/text.ts'], repo)).length).toBe(repo.motion.size);
  });

  it('any code file of a block counts as the block', () => {
    // The page imports the block's index.ts, which imports data.ts.
    expect(plan(['projects/registry/src/blocks/blog-01/data.ts'], repo).motion.ci).toContain(`${MOTION}/blog-01.test.ts`);
  });

  it('a meta.json and a deleted file count as their folder', () => {
    const code = plan([`${UI}/button/button.ts`], repo);
    for (const path of [`${UI}/button/button.meta.json`, `${UI}/button/a-file-that-was-deleted.ts`]) {
      const result = plan([path], repo);
      expect(result.motion).toEqual(code.motion);
      expect(result.components).toEqual(['button']);
    }
  });
});

describe('registry specs', () => {
  it('runs each spec whose imports reach the change, from where the registry project runs it', () => {
    const project = (JSON.parse(readFileSync(join(ROOT, 'angular.json'), 'utf8')) as {
      projects: { registry: { sourceRoot: string; architect: { test: { options: { include: string[]; exclude: string[] } } } } };
    }).projects.registry;
    const { include, exclude } = project.architect.test.options;
    const cwd = join(ROOT, project.sourceRoot);
    const toRepo = (file: string) => posix.normalize(`${project.sourceRoot}/${file.split('\\').join('/')}`);
    const excluded = new Set(globSync(exclude, { cwd }).map(toRepo));
    const runs = new Set(globSync(include, { cwd }).map(toRepo).filter((file) => !excluded.has(file)));

    const result = plan(['projects/registry/src/lib/popup.ts'], repo);
    expect(result.registrySpecs).toContain('projects/registry/styles/ui-sdk-nova/ui/popover/popover.verify.spec.ts');
    expect(planAll(repo).registrySpecs.toSorted()).toEqual([...runs].sort());
    expect(plan([`${UI}/countdown/countdown.ts`], repo).registrySpecs).not.toContain('projects/registry/styles/ui-sdk-nova/ui/popover/popover.verify.spec.ts');
  });
});

describe('the docs app and its preview pages', () => {
  it('a written component page checks that page', () => {
    const result = plan(['projects/docs/content/components/gauge.md'], repo);
    expect(result.previews).toEqual(['gauge']);
    expect([result.docs, result.layout, result.build]).toEqual([true, true, true]);
    expect(selected(result)).toEqual([]);
  });

  it('a file the frame of every preview loads with checks every page, and a lazy page of the docs app checks none', () => {
    expect(plan(['projects/docs/src/app/docs/layout/docs-page.ts'], repo).previews).toBe('all');
    expect(plan(['projects/docs/src/app/create/create-page.ts'], repo).previews).toEqual([]);
  });

  it('a layout test sets layout alone', () => {
    const result = plan(['verification/layout/tabs.test.ts'], repo);
    expect([result.docs, result.layout, result.build]).toEqual([false, true, false]);
  });
});

describe('the outputs of GitHub', () => {
  it('makes one shard per so many files, one to four', () => {
    expect([0, 1, 30, 31, 117, 500].map((count) => shards(count, 30))).toEqual([[], [1], [1], [1, 2], [1, 2, 3, 4], [1, 2, 3, 4]]);
  });

  it('writes every key, and refuses a path with a space', () => {
    const result = plan([`${UI}/countdown/countdown.ts`], repo);
    expect(githubOutput(result).split('\n')).toEqual(
      [
        `motion=${MOTION}/countdown.test.ts`,
        'motion-shards=[1]',
        expect.stringMatching(/^registry=\S+countdown\S* \S+countdown/),
        'registry-shards=[1]',
        'docs=true',
        'layout=true',
        'build=true',
        'previews=countdown',
      ],
    );
    expect(() => githubOutput({ ...result, motion: { ci: ['a b.test.ts'], agent: [] } })).toThrow();
  });
});

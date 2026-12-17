// The `init` item of any preset of /create, as shadcn's `/init?preset=<code>` answers for its CLI:
//   GET /r/init?preset=<code>[&primary=<L C H>]
// The static registry holds one `init` per style and icon library, all with the default theme. This
// one holds the style, the icon library, the theme and the fonts of the code, so one `shadcn add`
// sets an app up as the create page draws it. The two parameters are the ones of the page's address.
//
// scripts/build-init-function.ts bundles it for the deploy, so nothing here reads a file.
import { DEFAULT_PRESET, decodePreset, parsePrimary, settlePreset, type ThemePreset } from '../packages/theme/src';
import { APP_LAYOUT, fontPackages, presetComponentsJson, presetStylesheet } from './init-files';

/** An item as `shadcn build` writes it: each file carries its content. */
export interface BuiltItem {
  readonly name: string;
  readonly description?: string;
  readonly dependencies?: readonly string[];
  readonly files?: readonly { readonly path: string; readonly type: string; readonly target?: string; readonly content?: string }[];
}

/** What a build gives the function: the address it was made for, and its flat `r/init.json`. */
export interface InitSource {
  readonly url: string;
  readonly init: BuiltItem;
}

const DESCRIPTION =
  'Sets up a new Angular app: components.json, src/styles.css with the theme of your preset and its fonts, motion and typeset, and the cn helper.';

/** `init` with the two files a preset changes written for it, and its fonts in place of the default ones. */
export function presetInit({ url, init }: InitSource, preset: ThemePreset, primary: string | null): BuiltItem {
  const written = new Map([
    ['~/components.json', presetComponentsJson(url, preset)],
    [`~/${APP_LAYOUT.css}`, presetStylesheet(preset, primary)],
  ]);
  const files = (init.files ?? []).map((file) => {
    const content = written.get(file.target ?? '');
    written.delete(file.target ?? '');
    return content === undefined ? file : { ...file, content };
  });
  if (written.size) throw new Error(`init.json ships no ${[...written.keys()].join(' and no ')}.`);
  const defaults = fontPackages(DEFAULT_PRESET);
  const others = (init.dependencies ?? []).filter((name) => !defaults.includes(name));
  return { ...init, description: DESCRIPTION, dependencies: [...new Set([...others, ...fontPackages(preset)])].sort(), files };
}

// The CLI prints `error` and `message` of a failed answer.
const refuse = (message: string) => Response.json({ error: 'invalid_preset', message }, { status: 400, headers: { 'cache-control': 'no-store' } });

export function answerInit(source: InitSource, request: Request): Response {
  const query = new URL(request.url).searchParams;
  const code = query.get('preset');
  if (!code) return refuse(`Give a preset code, such as ${source.url}/r/init?preset=b27GcrRo. ${source.url}/create makes one.`);
  const decoded = decodePreset(code);
  if (!decoded.ok) return refuse(`This is not a preset code of t0-ui (${decoded.error.kind}). ${source.url}/create makes one.`);
  const given = query.get('primary');
  const primary = given ? parsePrimary(given) : null;
  if (given && !primary) return refuse('primary is the L, C and H of an OKLCH color, such as 0.6+0.2+30.');
  // The answer depends on the query and on the build alone. Vercel keeps it until the next deploy.
  return Response.json(presetInit(source, settlePreset(decoded.preset), primary), {
    headers: { 'cache-control': 'public, max-age=0, must-revalidate', 'vercel-cdn-cache-control': 'max-age=86400' },
  });
}

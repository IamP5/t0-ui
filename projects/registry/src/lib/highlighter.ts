import { Injectable } from '@angular/core';
import type { GrammarState, HighlighterCore } from 'shiki/core';

import { cn } from '@/lib/utils';

// Add the languages you need. Each one loads the first time it is used.
const languages = {
  bash: () => import('shiki/langs/shellscript.mjs'),
  css: () => import('shiki/langs/css.mjs'),
  diff: () => import('shiki/langs/diff.mjs'),
  html: () => import('shiki/langs/html.mjs'),
  javascript: () => import('shiki/langs/javascript.mjs'),
  json: () => import('shiki/langs/json.mjs'),
  jsx: () => import('shiki/langs/jsx.mjs'),
  markdown: () => import('shiki/langs/markdown.mjs'),
  python: () => import('shiki/langs/python.mjs'),
  sql: () => import('shiki/langs/sql.mjs'),
  tsx: () => import('shiki/langs/tsx.mjs'),
  typescript: () => import('shiki/langs/typescript.mjs'),
  yaml: () => import('shiki/langs/yaml.mjs'),
};
type Language = keyof typeof languages;

const aliases: Record<string, Language> = {
  js: 'javascript',
  md: 'markdown',
  py: 'python',
  sh: 'bash',
  shell: 'bash',
  shellscript: 'bash',
  ts: 'typescript',
  yml: 'yaml',
  zsh: 'bash',
};

function resolveLanguage(language: string): Language | 'ansi' | null {
  const name = language.toLowerCase();
  if (name === 'ansi') return name;
  if (Object.hasOwn(languages, name)) return name as Language;
  return Object.hasOwn(aliases, name) ? aliases[name] : null;
}

/**
 * Put on the element of every token, next to `[style]="token.style"`. The style carries the color
 * of both themes as custom properties, so the `.dark` class switches them without tokenizing again.
 */
export const HIGHLIGHT_TOKEN_CLASS = cn('text-(--shiki-light) dark:text-(--shiki-dark)');

export interface HighlightToken {
  readonly content: string;
  /** Absent on plain text that has not been highlighted. */
  readonly style?: Readonly<Record<string, string>>;
}

/** An empty line has no tokens. */
export type HighlightLine = readonly HighlightToken[];

export interface LanguageHighlighter {
  /**
   * Returns one entry per line, and the grammar state after the last line. Pass that state back
   * to continue where the code left off.
   */
  highlight(code: string, state?: GrammarState): { lines: HighlightLine[]; state?: GrammarState };
}

@Injectable({ providedIn: 'root' })
export class Highlighter {
  #core?: Promise<HighlighterCore>;

  // Everything from shiki is a dynamic import, so an app pays for it on the first highlight.
  #load(): Promise<HighlighterCore> {
    return (this.#core ??= Promise.all([import('shiki/core'), import('shiki/engine/javascript')]).then(
      ([{ createHighlighterCore }, { createJavaScriptRegexEngine }]) =>
        createHighlighterCore({
          themes: [import('shiki/themes/github-light.mjs'), import('shiki/themes/github-dark.mjs')],
          langs: [],
          engine: createJavaScriptRegexEngine({ forgiving: true }),
        }),
    ));
  }

  /** Loads a language. Resolves to null for a language that is not listed. */
  async load(language: string): Promise<LanguageHighlighter | null> {
    const lang = resolveLanguage(language);
    if (!lang) return null;

    const shiki = await this.#load();
    if (lang !== 'ansi' && !shiki.getLoadedLanguages().includes(lang)) {
      await shiki.loadLanguage(languages[lang]);
    }

    return {
      highlight(code, state) {
        const tokenize = (text: string) =>
          shiki.codeToTokens(text, {
            lang,
            themes: { light: 'github-light', dark: 'github-dark' },
            defaultColor: false,
            grammarState: state,
          }).tokens;

        // ANSI has no grammar state, so each line is tokenized on its own and gets the same
        // colors whether it arrives in one piece or streams.
        const tokens = lang === 'ansi' ? code.split('\n').flatMap((line) => tokenize(line)) : tokenize(code);

        return {
          lines: tokens.map((line) => line.map(({ content, htmlStyle }) => ({ content, style: htmlStyle }))),
          state: shiki.getLastGrammarState(tokens),
        };
      },
    };
  }

  /** Returns one entry per line, or null for a language that is not listed. */
  async highlight(code: string, language: string): Promise<HighlightLine[] | null> {
    return (await this.load(language))?.highlight(code).lines ?? null;
  }
}

/**
 * Markdown <-> HTML transforms for Vikunja task descriptions and comments.
 *
 * Vikunja stores HTML canonically. Agents prefer Markdown. These helpers
 * convert between the two when the server does not natively round-trip
 * Markdown (see Vikunja PR adding ?format=markdown).
 *
 * Idempotency: a string with no HTML tags is treated as already-Markdown;
 * a string that already contains tags is treated as already-HTML. Repeated
 * round-trips are stable.
 */

import { marked } from 'marked';
import TurndownService from 'turndown';
// @ts-expect-error - no published types for this plugin
import { gfm } from '@joplin/turndown-plugin-gfm';

const turndown = new TurndownService({
  headingStyle: 'atx',
  bulletListMarker: '-',
  codeBlockStyle: 'fenced',
  emDelimiter: '_',
});

turndown.use(gfm);

marked.setOptions({
  gfm: true,
  breaks: false,
  headerIds: false,
  mangle: false,
});

const HTML_TAG_RE = /<\/?[a-zA-Z][\s\S]*?>/;

export function looksLikeHtml(value: string): boolean {
  return HTML_TAG_RE.test(value);
}

export function htmlToMarkdown(value: string | null | undefined): string {
  if (value == null || value === '') return '';
  if (!looksLikeHtml(value)) return value;
  return turndown.turndown(value).trim();
}

export function markdownToHtml(value: string | null | undefined): string {
  if (value == null || value === '') return '';
  if (looksLikeHtml(value)) return value;
  const html = marked.parse(value, { async: false }) as string;
  return html.trim();
}

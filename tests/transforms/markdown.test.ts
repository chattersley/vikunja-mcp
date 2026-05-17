import {
  htmlToMarkdown,
  markdownToHtml,
  looksLikeHtml,
} from '../../src/transforms/markdown';

describe('markdown transforms', () => {
  describe('looksLikeHtml', () => {
    it('detects tags', () => {
      expect(looksLikeHtml('<p>hi</p>')).toBe(true);
      expect(looksLikeHtml('hi <strong>there</strong>')).toBe(true);
      expect(looksLikeHtml('<br/>')).toBe(true);
    });

    it('rejects plain text and markdown', () => {
      expect(looksLikeHtml('hi')).toBe(false);
      expect(looksLikeHtml('# heading\n\n- item')).toBe(false);
      expect(looksLikeHtml('a < b > c')).toBe(false);
      expect(looksLikeHtml('1 < 2')).toBe(false);
    });
  });

  describe('htmlToMarkdown', () => {
    it('returns empty for null/undefined/empty', () => {
      expect(htmlToMarkdown(null)).toBe('');
      expect(htmlToMarkdown(undefined)).toBe('');
      expect(htmlToMarkdown('')).toBe('');
    });

    it('passes through markdown unchanged when no tags present', () => {
      const md = '## Steps\n\n- one\n- two';
      expect(htmlToMarkdown(md)).toBe(md);
    });

    it('converts paragraphs', () => {
      expect(htmlToMarkdown('<p>hello world</p>')).toBe('hello world');
    });

    it('converts headings', () => {
      expect(htmlToMarkdown('<h2>Steps</h2>')).toBe('## Steps');
    });

    it('converts bullet lists', () => {
      const out = htmlToMarkdown('<ul><li>one</li><li>two</li></ul>');
      expect(out).toMatch(/-\s+one/);
      expect(out).toMatch(/-\s+two/);
    });

    it('converts task lists', () => {
      const html =
        '<ul><li><input type="checkbox" checked>done</li><li><input type="checkbox">todo</li></ul>';
      const out = htmlToMarkdown(html);
      expect(out).toMatch(/\[x\]\s*done/);
      expect(out).toMatch(/\[\s\]\s*todo/);
    });

    it('converts fenced code blocks', () => {
      const html = '<pre><code class="language-ts">const x = 1;</code></pre>';
      const out = htmlToMarkdown(html);
      expect(out).toContain('```');
      expect(out).toContain('const x = 1;');
    });

    it('converts tables (GFM)', () => {
      const html =
        '<table><thead><tr><th>a</th><th>b</th></tr></thead><tbody><tr><td>1</td><td>2</td></tr></tbody></table>';
      const out = htmlToMarkdown(html);
      expect(out).toMatch(/\|\s*a\s*\|/);
      expect(out).toMatch(/\|\s*1\s*\|/);
    });

    it('converts links and emphasis', () => {
      expect(htmlToMarkdown('<a href="https://x">x</a>')).toBe('[x](https://x)');
      expect(htmlToMarkdown('<strong>bold</strong>')).toBe('**bold**');
    });
  });

  describe('markdownToHtml', () => {
    it('returns empty for null/undefined/empty', () => {
      expect(markdownToHtml(null)).toBe('');
      expect(markdownToHtml(undefined)).toBe('');
      expect(markdownToHtml('')).toBe('');
    });

    it('passes through html unchanged when tags present', () => {
      const html = '<p>already html</p>';
      expect(markdownToHtml(html)).toBe(html);
    });

    it('converts paragraphs', () => {
      expect(markdownToHtml('hello world')).toBe('<p>hello world</p>');
    });

    it('converts headings', () => {
      expect(markdownToHtml('## Steps')).toBe('<h2>Steps</h2>');
    });

    it('converts lists', () => {
      const out = markdownToHtml('- one\n- two');
      expect(out).toContain('<li>one</li>');
      expect(out).toContain('<li>two</li>');
    });

    it('converts code blocks', () => {
      const out = markdownToHtml('```ts\nconst x = 1;\n```');
      expect(out).toContain('<code');
      expect(out).toContain('const x = 1;');
    });
  });

  describe('idempotency', () => {
    it('repeated htmlToMarkdown is stable', () => {
      const html = '<p>hello <strong>world</strong></p>';
      const first = htmlToMarkdown(html);
      const second = htmlToMarkdown(first);
      expect(second).toBe(first);
    });

    it('repeated markdownToHtml is stable', () => {
      const md = '## Steps\n\n- one\n- two';
      const first = markdownToHtml(md);
      const second = markdownToHtml(first);
      expect(second).toBe(first);
    });

    it('round-trip paragraphs', () => {
      const md = 'hello world';
      const html = markdownToHtml(md);
      expect(htmlToMarkdown(html)).toBe(md);
    });

    it('round-trip lists', () => {
      const md = '- one\n- two';
      const back = htmlToMarkdown(markdownToHtml(md));
      expect(back).toMatch(/-\s+one/);
      expect(back).toMatch(/-\s+two/);
    });

    it('round-trip headings', () => {
      const md = '## Steps';
      expect(htmlToMarkdown(markdownToHtml(md))).toBe(md);
    });
  });
});

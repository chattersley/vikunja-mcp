import {
  adaptTaskForRead,
  adaptTaskForWrite,
  adaptTaskListForRead,
  adaptCommentForRead,
  adaptCommentForWrite,
  adaptCommentListForRead,
} from '../../src/transforms/markdown-adapter';

describe('markdown adapter', () => {
  describe('adaptTaskForRead', () => {
    it('converts HTML description to Markdown by default', () => {
      const t = { id: 1, description: '<p>hi</p>' };
      expect(adaptTaskForRead(t).description).toBe('hi');
    });

    it('leaves task untouched for html format', () => {
      const t = { id: 1, description: '<p>hi</p>' };
      expect(adaptTaskForRead(t, 'html')).toBe(t);
    });

    it('handles missing description', () => {
      expect(adaptTaskForRead({ id: 1 }).description).toBeUndefined();
      expect(adaptTaskForRead({ id: 1, description: '' }).description).toBe('');
      expect(adaptTaskForRead({ id: 1, description: null }).description).toBeNull();
    });

    it('idempotent on already-markdown text', () => {
      const t = { id: 1, description: '## Steps\n\n- one' };
      expect(adaptTaskForRead(t).description).toBe('## Steps\n\n- one');
    });
  });

  describe('adaptTaskForWrite', () => {
    it('converts Markdown description to HTML by default', () => {
      const t = { description: '## hi' };
      expect(adaptTaskForWrite(t).description).toBe('<h2>hi</h2>');
    });

    it('leaves description untouched for html format', () => {
      const t = { description: '## hi' };
      expect(adaptTaskForWrite(t, 'html')).toBe(t);
    });

    it('skips empty description', () => {
      expect(adaptTaskForWrite({ description: '' }).description).toBe('');
      expect(adaptTaskForWrite({}).description).toBeUndefined();
    });
  });

  describe('adaptTaskListForRead', () => {
    it('maps over tasks', () => {
      const out = adaptTaskListForRead([
        { description: '<p>a</p>' },
        { description: '<p>b</p>' },
      ]);
      expect(out.map((t) => t.description)).toEqual(['a', 'b']);
    });

    it('passes through for html', () => {
      const list = [{ description: '<p>x</p>' }];
      expect(adaptTaskListForRead(list, 'html')).toBe(list);
    });
  });

  describe('comment adapters', () => {
    it('reads convert comment HTML to MD', () => {
      expect(adaptCommentForRead({ comment: '<p>hello</p>' }).comment).toBe('hello');
    });

    it('writes convert comment MD to HTML', () => {
      expect(adaptCommentForWrite({ comment: '**bold**' }).comment).toBe('<p><strong>bold</strong></p>');
    });

    it('list pass-through for html', () => {
      const list = [{ comment: '<p>x</p>' }];
      expect(adaptCommentListForRead(list, 'html')).toBe(list);
    });

    it('list maps for markdown', () => {
      const out = adaptCommentListForRead([{ comment: '<p>a</p>' }]);
      expect(out[0]?.comment).toBe('a');
    });

    it('handles missing comment', () => {
      expect(adaptCommentForRead({}).comment).toBeUndefined();
      expect(adaptCommentForWrite({}).comment).toBeUndefined();
      expect(adaptCommentForRead({ comment: '' }).comment).toBe('');
      expect(adaptCommentForWrite({ comment: '' }).comment).toBe('');
      expect(adaptCommentForRead({ comment: null }).comment).toBeNull();
      expect(adaptCommentForWrite({ comment: null }).comment).toBeNull();
    });
  });
});

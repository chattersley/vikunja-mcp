/**
 * Markdown adapter for Vikunja entities.
 *
 * Vikunja stores task descriptions and comment bodies as HTML. Agents want
 * Markdown. This adapter applies htmlToMarkdown / markdownToHtml at the
 * service boundary so the rest of the codebase can pretend Vikunja speaks
 * Markdown natively.
 *
 * Today the adapter always converts. When the server gains `?format=markdown`
 * support (see ServerCapabilities) a future raw-HTTP client can request
 * Markdown on the wire directly; until then, client-side conversion covers
 * every Vikunja version transparently.
 *
 * Idempotent: applying twice or to already-converted text is a no-op
 * (looksLikeHtml gate inside the transforms).
 */

import { htmlToMarkdown, markdownToHtml } from './markdown';

export type TextFormat = 'markdown' | 'html';

interface DescribedEntity {
  description?: string | null;
}

interface CommentedEntity {
  comment?: string | null;
}

/** Convert description from server form (HTML) to the format the agent asked for. */
export function adaptTaskForRead<T extends DescribedEntity>(task: T, format: TextFormat = 'markdown'): T {
  if (task === null || task === undefined) return task;
  if (format === 'html') return task;
  if (task.description === null || task.description === undefined || task.description === '') return task;
  return { ...task, description: htmlToMarkdown(task.description) };
}

/** Convert task list. */
export function adaptTaskListForRead<T extends DescribedEntity>(tasks: T[], format: TextFormat = 'markdown'): T[] {
  if (format === 'html') return tasks;
  return tasks.map((t) => adaptTaskForRead(t, format));
}

/** Convert description from the agent's format to HTML for Vikunja storage. */
export function adaptTaskForWrite<T extends DescribedEntity>(task: T, format: TextFormat = 'markdown'): T {
  if (task === null || task === undefined) return task;
  if (format === 'html') return task;
  if (task.description === null || task.description === undefined || task.description === '') return task;
  return { ...task, description: markdownToHtml(task.description) };
}

export function adaptCommentForRead<T extends CommentedEntity>(comment: T, format: TextFormat = 'markdown'): T {
  if (comment === null || comment === undefined) return comment;
  if (format === 'html') return comment;
  if (comment.comment === null || comment.comment === undefined || comment.comment === '') return comment;
  return { ...comment, comment: htmlToMarkdown(comment.comment) };
}

export function adaptCommentListForRead<T extends CommentedEntity>(
  comments: T[],
  format: TextFormat = 'markdown',
): T[] {
  if (format === 'html') return comments;
  return comments.map((c) => adaptCommentForRead(c, format));
}

export function adaptCommentForWrite<T extends CommentedEntity>(comment: T, format: TextFormat = 'markdown'): T {
  if (comment === null || comment === undefined) return comment;
  if (format === 'html') return comment;
  if (comment.comment === null || comment.comment === undefined || comment.comment === '') return comment;
  return { ...comment, comment: markdownToHtml(comment.comment) };
}

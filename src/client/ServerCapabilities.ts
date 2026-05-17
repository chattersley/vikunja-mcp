/**
 * Server capability probe.
 *
 * Hits Vikunja's `/api/v1/info` once per session to learn what the server
 * supports. Currently used to detect the upstream `?format=markdown`
 * round-trip (Vikunja PR adding agent-friendly Markdown on the wire).
 *
 * Detection rules, in order:
 * 1. Env override `VIKUNJA_MARKDOWN_FORMAT=1` -> enabled
 *    Env override `VIKUNJA_MARKDOWN_FORMAT=0` -> disabled
 * 2. `/info` response advertises `features.markdown_format === true`
 * 3. Server version >= MARKDOWN_FORMAT_MIN_VERSION
 * 4. Otherwise: disabled (fall back to client-side conversion).
 *
 * The min-version constant is a placeholder until the upstream PR lands;
 * bump it once the cutoff is known.
 */

import { logger } from '../utils/logger';

export interface ServerCapabilities {
  markdownFormat: boolean;
  version?: string;
  probedAt: Date;
}

interface InfoResponse {
  version?: string;
  features?: Record<string, unknown>;
}

// Sentinel: bump once upstream merges the ?format=markdown PR and we know
// the first version that ships it. Until then, version-based detection
// is effectively off and we rely on the env override or features map.
const MARKDOWN_FORMAT_MIN_VERSION = '99.0.0';

export function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map((n) => parseInt(n, 10) || 0);
  const pb = b.split('.').map((n) => parseInt(n, 10) || 0);
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i++) {
    const da = pa[i] ?? 0;
    const db = pb[i] ?? 0;
    if (da !== db) return da - db;
  }
  return 0;
}

export function detectMarkdownFormat(info: InfoResponse, env: NodeJS.ProcessEnv = process.env): boolean {
  const override = env.VIKUNJA_MARKDOWN_FORMAT;
  if (override === '1' || override === 'true') return true;
  if (override === '0' || override === 'false') return false;

  if (info.features && info.features.markdown_format === true) return true;

  const version = (info.version ?? '').replace(/^v/, '');
  if (version && compareVersions(version, MARKDOWN_FORMAT_MIN_VERSION) >= 0) {
    return true;
  }
  return false;
}

export async function probeServerCapabilities(
  apiUrl: string,
  apiToken?: string,
  fetchImpl: typeof fetch = fetch,
): Promise<ServerCapabilities> {
  const url = `${apiUrl.replace(/\/$/, '')}/info`;
  const headers: Record<string, string> = { Accept: 'application/json' };
  if (apiToken) headers.Authorization = `Bearer ${apiToken}`;

  try {
    const res = await fetchImpl(url, { headers });
    if (!res.ok) {
      logger.debug('Server capability probe got %d from %s', res.status, url);
      return { markdownFormat: false, probedAt: new Date() };
    }
    const info = (await res.json()) as InfoResponse;
    const caps: ServerCapabilities = {
      markdownFormat: detectMarkdownFormat(info),
      probedAt: new Date(),
    };
    if (info.version !== undefined) caps.version = info.version;
    logger.debug('Server capabilities probed: %o', caps);
    return caps;
  } catch (err) {
    logger.debug('Server capability probe failed: %s', (err as Error).message);
    return { markdownFormat: false, probedAt: new Date() };
  }
}

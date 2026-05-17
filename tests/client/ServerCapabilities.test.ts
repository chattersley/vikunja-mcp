import {
  compareVersions,
  detectMarkdownFormat,
  probeServerCapabilities,
} from '../../src/client/ServerCapabilities';

describe('compareVersions', () => {
  it.each([
    ['1.2.3', '1.2.3', 0],
    ['1.2.4', '1.2.3', 1],
    ['1.2.3', '1.2.4', -1],
    ['2.0.0', '1.99.99', 1],
    ['0.22.0', '0.22.1', -1],
    ['1.2', '1.2.0', 0],
  ])('compare(%s, %s)', (a, b, expected) => {
    const sign = Math.sign(compareVersions(a, b));
    expect(sign).toBe(expected);
  });

  it('treats non-numeric segments as 0', () => {
    expect(compareVersions('1.x.0', '1.0.0')).toBe(0);
  });
});

describe('detectMarkdownFormat', () => {
  it('env override true wins', () => {
    expect(detectMarkdownFormat({ version: '0.0.1' }, { VIKUNJA_MARKDOWN_FORMAT: '1' })).toBe(true);
    expect(detectMarkdownFormat({ version: '0.0.1' }, { VIKUNJA_MARKDOWN_FORMAT: 'true' })).toBe(true);
  });

  it('env override false wins over features map', () => {
    expect(
      detectMarkdownFormat(
        { features: { markdown_format: true } },
        { VIKUNJA_MARKDOWN_FORMAT: '0' },
      ),
    ).toBe(false);
  });

  it('features map enables when no override', () => {
    expect(detectMarkdownFormat({ features: { markdown_format: true } }, {})).toBe(true);
  });

  it('default is false for unknown versions and no features map', () => {
    expect(detectMarkdownFormat({ version: '0.22.0' }, {})).toBe(false);
    expect(detectMarkdownFormat({}, {})).toBe(false);
  });

  it('strips leading v on version', () => {
    expect(detectMarkdownFormat({ version: 'v99.0.0' }, {})).toBe(true);
  });
});

describe('probeServerCapabilities', () => {
  function mockFetch(impl: (url: string) => Promise<Response>): typeof fetch {
    return impl as unknown as typeof fetch;
  }

  it('probes /info and returns capabilities', async () => {
    const fetchImpl = mockFetch(async (url) => {
      expect(url).toBe('https://vikunja.test/info');
      return new Response(JSON.stringify({ version: '99.0.0' }), {
        status: 200,
        headers: { 'content-type': 'application/json' },
      });
    });
    const caps = await probeServerCapabilities('https://vikunja.test', undefined, fetchImpl);
    expect(caps.markdownFormat).toBe(true);
    expect(caps.version).toBe('99.0.0');
    expect(caps.probedAt).toBeInstanceOf(Date);
  });

  it('strips trailing slash on apiUrl', async () => {
    const fetchImpl = mockFetch(async (url) => {
      expect(url).toBe('https://vikunja.test/info');
      return new Response(JSON.stringify({ version: '0.22.0' }), { status: 200 });
    });
    const caps = await probeServerCapabilities('https://vikunja.test/', undefined, fetchImpl);
    expect(caps.markdownFormat).toBe(false);
  });

  it('sends bearer token when provided', async () => {
    let seenAuth: string | undefined;
    const wrappedFetch = ((_url: string, init?: RequestInit) => {
      seenAuth = (init?.headers as Record<string, string> | undefined)?.Authorization;
      return Promise.resolve(new Response('{}', { status: 200 }));
    }) as unknown as typeof fetch;
    await probeServerCapabilities('https://vikunja.test', 'tk_abc', wrappedFetch);
    expect(seenAuth).toBe('Bearer tk_abc');
  });

  it('returns markdownFormat=false on non-200 response', async () => {
    const fetchImpl = mockFetch(async () => new Response('nope', { status: 500 }));
    const caps = await probeServerCapabilities('https://vikunja.test', undefined, fetchImpl);
    expect(caps.markdownFormat).toBe(false);
    expect(caps.version).toBeUndefined();
  });

  it('returns markdownFormat=false when fetch throws', async () => {
    const fetchImpl = mockFetch(async () => {
      throw new Error('connection refused');
    });
    const caps = await probeServerCapabilities('https://vikunja.test', undefined, fetchImpl);
    expect(caps.markdownFormat).toBe(false);
  });
});

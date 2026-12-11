// @vitest-environment node
import { describe, expect, it } from 'vitest';
import { buildCsp, parseApiOrigin } from './security';

describe('parseApiOrigin', () => {
  it('defaults to the local API', () => {
    expect(parseApiOrigin(undefined)).toBe('http://localhost:3000');
  });

  it('keeps only the origin, so a URL cannot inject CSP directives', () => {
    expect(parseApiOrigin('https://example.com/x; script-src *')).toBe('https://example.com');
  });

  it.each(['file:///etc/passwd', 'not a url'])('rejects %s', (value) => {
    expect(() => parseApiOrigin(value)).toThrow();
  });
});

describe('buildCsp', () => {
  it('forbids inline scripts and unknown connections in production', () => {
    const csp = buildCsp('http://localhost:3000');
    expect(csp).toContain("script-src 'self';");
    expect(csp).toContain("connect-src 'self' http://localhost:3000;");
  });

  it('allows the dev server websocket in development', () => {
    expect(buildCsp('http://localhost:3000', 'http://localhost:5173/')).toContain(
      'ws://localhost:5173',
    );
  });
});

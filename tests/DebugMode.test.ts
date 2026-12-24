import { afterEach, describe, expect, it, vi } from 'vitest';
import { isDebugEnabled } from '../src/DebugMode.js';

/**
 * Test suite for the debug-mode gate (src/DebugMode.ts)
 *
 * `isDebugEnabled` is the single switch behind the Babylon inspector
 * shortcut. It reads the URL (`?debug`/`?dev`) and the build-time
 * `VITE_DEBUG` flag, so each case stubs whichever of the two it needs.
 * The dev-server path (`!import.meta.env.PROD`) lives in src/Main.ts,
 * which is DOM glue excluded from coverage; this gate is its testable
 * half.
 */
describe('isDebugEnabled', () => {
  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  /** Points `globalThis.location.search` at the given query string. */
  function withSearch(search: string): void {
    vi.stubGlobal('location', { search });
  }

  it('is off for a plain build with no query string', () => {
    withSearch('');
    expect(isDebugEnabled()).toBe(false);
  });

  it('turns on for ?debug', () => {
    withSearch('?debug');
    expect(isDebugEnabled()).toBe(true);
  });

  it('turns on for ?dev', () => {
    withSearch('?dev');
    expect(isDebugEnabled()).toBe(true);
  });

  it('ignores unrelated query parameters', () => {
    withSearch('?foo=1&bar=2');
    expect(isDebugEnabled()).toBe(false);
  });

  it('turns on when VITE_DEBUG is baked in as "true"', () => {
    withSearch('');
    vi.stubEnv('VITE_DEBUG', 'true');
    expect(isDebugEnabled()).toBe(true);
  });

  it('stays off for a non-"true" VITE_DEBUG value', () => {
    withSearch('');
    vi.stubEnv('VITE_DEBUG', '1');
    expect(isDebugEnabled()).toBe(false);
  });
});

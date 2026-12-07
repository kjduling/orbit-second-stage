import { existsSync } from 'node:fs';
import { basename, join } from 'node:path';
import { describe, expect, it } from 'vitest';
import { appBuildTargets, root } from '../scripts/electron-build.mjs';

/**
 * These options decide how the main and preload processes get bundled. A
 * regression here is silent: the build still succeeds but produces a bundle
 * Electron cannot load, so the invariants are pinned explicitly.
 */
describe('appBuildTargets', () => {
  const targets = appBuildTargets();

  it('resolves the project root', () => {
    expect(existsSync(join(root, 'package.json'))).toBe(true);
  });

  it('returns one target per Electron process', () => {
    expect(targets).toHaveLength(2);
  });

  it('bundles main and preload to .cjs inside dist-electron', () => {
    expect(targets.map((t) => basename(t.outfile as string))).toEqual(['main.cjs', 'preload.cjs']);
    for (const target of targets) {
      expect(target.outfile).toContain(join('dist-electron', '/'));
    }
  });

  it('emits CommonJS so the type: module package still loads', () => {
    for (const target of targets) {
      expect(target.format).toBe('cjs');
    }
  });

  it('keeps electron external so the runtime is not bundled in', () => {
    for (const target of targets) {
      expect(target.external).toContain('electron');
    }
  });

  it('keeps steamworks.js external so the native binding resolves at runtime', () => {
    // steamworks.js is a napi native module; bundling it would break `.node`
    // resolution and drop the Steam redistributables in its dist/ folder.
    for (const target of targets) {
      expect(target.external).toContain('steamworks.js');
    }
  });

  it('bundles and targets Node', () => {
    for (const target of targets) {
      expect(target.bundle).toBe(true);
      expect(target.platform).toBe('node');
    }
  });

  it('points at entry files that actually exist', () => {
    for (const target of targets) {
      const [entryPoint] = target.entryPoints as string[];
      expect(entryPoint.startsWith(root)).toBe(true);
      expect(existsSync(entryPoint)).toBe(true);
    }
  });
});

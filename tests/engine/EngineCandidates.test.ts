/**
 * Engine candidate + options contract tests (implementation_plan.md, Files →
 * Render layer engine bootstrap; ported from ../orbit-second-stage
 * packages/engine/tests/EngineCandidates.test.ts).
 *
 * The candidates are the app's Babylon-facing half of the engine strategy:
 * EngineFactory sequences them without ever importing an engine. These tests
 * hold each candidate to the one engine it claims to build — so no log or
 * name can claim WebGPU while constructing WebGL — and to the options that
 * engine should receive. Both candidates import their engine module lazily
 * (dynamic import), which keeps the WebGPU and WebGL implementations in
 * separate chunks; vi.mock intercepts dynamic imports the same way as static
 * ones, so the engine modules stay mocked here.
 */
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/**
 * Mocked Babylon engine entry points.
 *
 * The candidates reach each engine through the same explicit subpath the app
 * uses, so replacing those two modules is enough to observe which engine is
 * built and the options it receives — including through the dynamic imports
 * inside create(). `IsSupportedAsync` is no longer referenced (support is a
 * cheap synchronous `navigator.gpu` check), but `CreateAsync` remains the
 * engine factory entry point. Declared with vi.hoisted because vi.mock is
 * hoisted above the import under test.
 */
const { CreateAsyncMock, EngineMock } = vi.hoisted(() => ({
  CreateAsyncMock: vi.fn(),
  EngineMock: vi.fn(),
}));

vi.mock('@babylonjs/core/Engines/webgpuEngine', () => ({
  WebGPUEngine: {
    CreateAsync: CreateAsyncMock,
  },
}));

vi.mock('@babylonjs/core/Engines/engine', () => ({ Engine: EngineMock }));

import { WebGpuEngineCandidate } from '../../src/engine/WebGpuEngineCandidate.js';
import { WebGlEngineCandidate } from '../../src/engine/WebGlEngineCandidate.js';
import { WEBGL_ENGINE_OPTIONS, WEBGPU_ENGINE_OPTIONS } from '../../src/engine/EngineOptions.js';

/**
 * Replaces the global `navigator` for the duration of one test. Node ships a
 * `navigator` global without `gpu`, so both branches of the capability probe
 * need an explicit stub.
 */
const stubNavigator = (value: unknown): void => {
  vi.stubGlobal('navigator', value);
};

describe('WebGpuEngineCandidate', () => {
  beforeEach(() => {
    CreateAsyncMock.mockReset();
  });

  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it('names the engine it builds', () => {
    expect(new WebGpuEngineCandidate().name).toBe('WebGPU');
  });

  it('reports support from the navigator.gpu presence check', () => {
    stubNavigator({ gpu: {} });
    expect(new WebGpuEngineCandidate().isSupported()).toBe(true);
  });

  it('reports no support when navigator.gpu is absent', () => {
    stubNavigator({});
    expect(new WebGpuEngineCandidate().isSupported()).toBe(false);
  });

  it('lazily imports and builds the WebGPU engine with the WebGPU options', async () => {
    const engine = { id: 'webgpu' };
    CreateAsyncMock.mockResolvedValue(engine);
    const canvas = {} as HTMLCanvasElement;

    await expect(new WebGpuEngineCandidate().create(canvas)).resolves.toBe(engine);
    expect(CreateAsyncMock).toHaveBeenCalledWith(canvas, WEBGPU_ENGINE_OPTIONS);
    expect(EngineMock).not.toHaveBeenCalled();
  });
});

describe('WebGlEngineCandidate', () => {
  beforeEach(() => {
    EngineMock.mockReset();
  });

  it('names the engine it builds', () => {
    expect(new WebGlEngineCandidate().name).toBe('WebGL');
  });

  it('is always supported, as the fallback', () => {
    expect(new WebGlEngineCandidate().isSupported()).toBe(true);
  });

  it('lazily imports and builds the WebGL engine with the WebGL options', async () => {
    const engine = { id: 'webgl' };
    EngineMock.mockImplementation(function () {
      return engine;
    });
    const canvas = {} as HTMLCanvasElement;

    await expect(new WebGlEngineCandidate().create(canvas)).resolves.toBe(engine);
    expect(EngineMock).toHaveBeenCalledWith(canvas, true, WEBGL_ENGINE_OPTIONS, true);
    expect(CreateAsyncMock).not.toHaveBeenCalled();
  });
});

describe('engine options', () => {
  it('applies the same engine-agnostic options to both engines', () => {
    const sharedOptions = {
      antialias: true,
      adaptToDeviceRatio: true,
      audioEngine: true,
      useHighPrecisionMatrix: true,
      premultipliedAlpha: true,
      doNotHandleContextLost: false,
      stencil: true,
      powerPreference: 'high-performance',
    };

    expect(WEBGL_ENGINE_OPTIONS).toMatchObject(sharedOptions);
    expect(WEBGPU_ENGINE_OPTIONS).toMatchObject(sharedOptions);
  });

  it('keeps the WebGL-only context options off the WebGPU engine', () => {
    expect(WEBGL_ENGINE_OPTIONS).toMatchObject({ preserveDrawingBuffer: true, alpha: true });
    expect(WEBGPU_ENGINE_OPTIONS).not.toHaveProperty('preserveDrawingBuffer');
    expect(WEBGPU_ENGINE_OPTIONS).not.toHaveProperty('alpha');
  });
});

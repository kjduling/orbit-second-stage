import type { AbstractMesh } from '@babylonjs/core/Meshes/abstractMesh.js';
import type { Scene } from '@babylonjs/core/scene.js';
import { Component } from './Component.js';
import { Logger } from '@orbit-second-stage/logger';

/**
 * Represents a visual component that can be attached to a GameObject.
 * It creates and manages a mesh using a provided factory function.
 */
export class VisualComponent extends Component {
  /**
   * The mesh created by the component, or null when the factory produced no
   * visual - for example when the model behind it failed to load. A missing
   * visual leaves the GameObject without a body to draw; it does not make the
   * GameObject unusable, so the lifecycle carries on regardless.
   */
  private mesh: AbstractMesh | null = null;

  /**
   * Creates a new VisualComponent with a mesh factory function
   * @param meshFactory Function that creates the mesh when the component awakens.
   * Returning null means "no visual": the component stays empty instead of
   * failing the GameObject's lifecycle.
   */
  public constructor(private readonly meshFactory: (scene: Scene) => Promise<AbstractMesh | null>) {
    super();
  }

  /**
   * Initializes the component by creating the mesh using the factory function
   * Parents the mesh to the GameObject's transform
   *
   * A factory that resolves to null is logged and accepted: the GameObject
   * keeps running without a visual rather than failing its awake() and taking
   * the rest of the stage with it.
   */
  public override async awake(): Promise<void> {
    await Promise.resolve(super.awake());

    const scene = this.gameObject.transform.getScene();
    const mesh = await this.meshFactory(scene);

    if (!mesh) {
      Logger.warn(`VisualComponent on "${this.gameObject.name}" has no mesh: nothing to display`);
      return;
    }

    this.mesh = mesh;

    // parent mesh to the transform
    mesh.parent = this.gameObject.transform;
  }

  /**
   * Cleanup when component is destroyed.
   * A component with no mesh has nothing to dispose.
   */
  public override async destroy(): Promise<void> {
    this.mesh?.dispose();
    this.mesh = null;
    await Promise.resolve(super.destroy?.());
  }
}

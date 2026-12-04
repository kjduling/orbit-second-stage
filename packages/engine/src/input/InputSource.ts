import type { InputAction } from './InputAction.js';

/**
 * Callback invoked when the held state of an {@link InputAction} changes.
 * @param active True when the action became held, false when it was released.
 */
export type InputActionCallback = (active: boolean) => void;

/**
 * Minimal subscription contract that gameplay components depend on.
 *
 * Components that only need to observe input should depend on this interface
 * rather than on the concrete {@link InputSystem}. That keeps the keyboard /
 * DOM binding inside InputSystem and lets tests supply a plain object that
 * implements the same two methods, with no Babylon.js Scene and no
 * StageManager singleton in play.
 */
export interface InputSource {
  /**
   * Registers a callback for the given action.
   * @param action The action to observe
   * @param callback Function to invoke when the action state changes
   */
  on(action: InputAction, callback: InputActionCallback): void;

  /**
   * Unregisters a previously registered callback.
   * Passing the exact same function reference used with `on` is required.
   * Unsubscribing a callback that was never registered is a no-op.
   * @param action The action the callback was registered against
   * @param callback The exact function reference passed to `on`
   */
  off(action: InputAction, callback: InputActionCallback): void;
}

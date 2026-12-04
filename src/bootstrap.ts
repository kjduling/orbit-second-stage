import { Logger } from "@orbit-second-stage/logger";
import { Main } from "./main";

/**
 * App entry point.
 *
 * Deliberately separate from `main.ts`: importing `main.ts` must not construct
 * an instance or touch the DOM, so the `Main` class stays a pure, importable
 * unit. This module is the only place with the side effect of booting the game,
 * and it is what `index.html` loads.
 */
export function bootstrap(): void {
    const main = new Main();
    try {
        main.initialize().catch(error => {
            Logger.error('Unhandled error during game initialization', error);

            // Display fallback error UI if initialization fails completely
            showStartupFailure();
        });
    } catch (error) {
        Logger.error('Synchronous error during game initialization', error);
    }
}

/**
 * Renders the last-resort error panel shown when the game cannot start at all.
 * `Main.initialize()` reports its own failures; this covers a rejection that
 * escapes that path.
 */
function showStartupFailure(): void {
    const errorDiv = document.createElement('div');
    errorDiv.style.cssText = `
        position: fixed;
        top: 50%;
        left: 50%;
        transform: translate(-50%, -50%);
        background: #ff4444;
        color: white;
        padding: 20px;
        border-radius: 8px;
        font-family: Arial, sans-serif;
        text-align: center;
        z-index: 1000;
    `;
    errorDiv.innerHTML = `
        <h2>Game Failed to Start</h2>
        <p>A critical error occurred during initialization.</p>
        <button onclick="location.reload()" style="
            background: white;
            color: #ff4444;
            border: none;
            padding: 10px 20px;
            border-radius: 4px;
            cursor: pointer;
            margin-top: 10px;
        ">Reload</button>
    `;
    document.body.appendChild(errorDiv);
}

bootstrap();

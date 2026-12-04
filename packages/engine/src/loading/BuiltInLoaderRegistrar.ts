/**
 * Runs a registration callback at most once.
 *
 * Registering Babylon's built-in scene loaders is a process-wide side effect,
 * not per-scene state, so it must run exactly once no matter how many stages
 * later import a model. The app owns the actual registration - importing
 * `@babylonjs/loaders/dynamic` here would pull every loader into this package's
 * barrel - while this class owns only the "once" guarantee. The composition root
 * constructs a single instance and calls {@link registerOnce} during startup.
 */
export class BuiltInLoaderRegistrar {
    /** Whether the registration callback has already run. */
    private registered = false;

    /**
     * @param register The registration callback to run at most once.
     */
    public constructor(private readonly register: () => void) {}

    /**
     * Runs the registration callback, unless it has already run.
     */
    public registerOnce(): void {
        if (this.registered) {
            return;
        }

        this.registered = true;
        this.register();
    }
}

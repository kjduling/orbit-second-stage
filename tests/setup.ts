// jsdom does not implement matchMedia, which @babylonjs/inspector calls at
// import time. Stub the minimum the inspector needs.
if (typeof window.matchMedia !== "function") {
    window.matchMedia = (query: string) => ({
        matches: false,
        media: query,
        onchange: null,
        addListener: () => { },
        removeListener: () => { },
        addEventListener: () => { },
        removeEventListener: () => { },
        dispatchEvent: () => false,
    }) as MediaQueryList;
}

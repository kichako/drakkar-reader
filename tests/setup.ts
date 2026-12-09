import { cleanup } from "@testing-library/react";

// jsdom lacks these browser APIs: minimal stubs for the tests.
class ResizeObserverStub { observe(){} unobserve(){} disconnect(){} }
globalThis.ResizeObserver ??= ResizeObserverStub as unknown as typeof ResizeObserver;
window.matchMedia ??= ((query: string) => ({ matches: false, media: query, addEventListener(){}, removeEventListener(){}, onchange: null, addListener(){}, removeListener(){}, dispatchEvent: () => false })) as typeof window.matchMedia;
window.scrollTo = (() => {}) as typeof window.scrollTo;
Element.prototype.scrollTo = function(){} as typeof Element.prototype.scrollTo;

afterEach(() => cleanup());

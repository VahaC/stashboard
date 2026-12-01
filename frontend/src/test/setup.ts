// V6.8.1 — global test setup: pulls in jest-dom's custom matchers
// (toBeInTheDocument, toBeChecked, …) for every test file.
import '@testing-library/jest-dom/vitest'

// V10.7 — jsdom has no ResizeObserver; cmdk's Command.List uses one to track
// its height, and several pages (e.g. DockerInstances' pack layout) use one
// too. A minimal no-op stub is enough for tests that don't assert on sizing.
if (typeof globalThis.ResizeObserver === 'undefined') {
  globalThis.ResizeObserver = class {
    observe() { /* no-op */ }
    unobserve() { /* no-op */ }
    disconnect() { /* no-op */ }
  }
}

// jsdom also has no scrollIntoView (cmdk calls it when moving the
// keyboard-selected item into view).
if (typeof Element.prototype.scrollIntoView !== 'function') {
  Element.prototype.scrollIntoView = () => { /* no-op */ }
}

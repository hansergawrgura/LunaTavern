import '@testing-library/jest-dom/vitest';

// Polyfill native <dialog> methods because jsdom does not implement showModal/show/close.
if (typeof HTMLDialogElement !== 'undefined') {
  if (typeof HTMLDialogElement.prototype.showModal !== 'function') {
    HTMLDialogElement.prototype.showModal = function showModal(): void {
      if (!this.open) {
        this.open = true;
      }
    };
  }

  if (typeof HTMLDialogElement.prototype.show !== 'function') {
    HTMLDialogElement.prototype.show = function show(): void {
      if (!this.open) {
        this.open = true;
      }
    };
  }

  if (typeof HTMLDialogElement.prototype.close !== 'function') {
    HTMLDialogElement.prototype.close = function close(returnValue?: string): void {
      if (typeof returnValue === 'string') {
        this.returnValue = returnValue;
      }
      if (this.open) {
        this.open = false;
      }
      this.dispatchEvent(new Event('close'));
    };
  }
}

// Polyfill window.matchMedia for responsive viewport tests under jsdom.
if (typeof window !== 'undefined' && typeof window.matchMedia !== 'function') {
  Object.defineProperty(window, 'matchMedia', {
    writable: true,
    configurable: true,
    value: (query: string): MediaQueryList => ({
      matches: false,
      media: query,
      onchange: null,
      addListener: () => {},
      removeListener: () => {},
      addEventListener: () => {},
      removeEventListener: () => {},
      dispatchEvent: () => false,
    }),
  });
}

// Polyfill Element.prototype.scrollIntoView for command palette and setting focus scrolling.
if (typeof Element !== 'undefined' && typeof Element.prototype.scrollIntoView !== 'function') {
  Element.prototype.scrollIntoView = () => {};
}

// Polyfill ResizeObserver for @tanstack/react-virtual in jsdom.
if (typeof globalThis.ResizeObserver === 'undefined') {
  class ResizeObserverPolyfill implements ResizeObserver {
    observe(): void {}
    unobserve(): void {}
    disconnect(): void {}
  }

  globalThis.ResizeObserver = ResizeObserverPolyfill;
}

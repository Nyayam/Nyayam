// useLazyScene (DEC-066): a scene starts only once its box is on screen and the browser is idle, and a page that
// goes away before then starts nothing.
import { render } from '@testing-library/react';
import { createElement } from 'react';
import { afterEach, beforeEach, expect, it, vi } from 'vitest';
import { useLazyScene } from './lazyScene.js';

let observers = [];
class FakeObserver {
  constructor(callback) {
    this.callback = callback;
    observers.push(this);
  }
  observe(el) {
    this.el = el;
  }
  disconnect() {}
  enter() {
    this.callback([{ isIntersecting: true, target: this.el }]);
  }
}

function Scene({ start }) {
  const { box, canvas } = useLazyScene(start, false);
  return createElement('div', { ref: box }, createElement('canvas', { ref: canvas }));
}

beforeEach(() => {
  observers = [];
  vi.useFakeTimers();
  vi.stubGlobal('IntersectionObserver', FakeObserver);
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

it('starts the scene once its box is on screen and the browser is idle', () => {
  const start = vi.fn(() => Promise.resolve(null));
  render(createElement(Scene, { start }));
  observers[0].enter();
  expect(start).not.toHaveBeenCalled(); // it waits for idle time
  vi.runAllTimers();
  expect(start).toHaveBeenCalledTimes(1);
});

it('starts nothing when the page goes away while the start is still waiting for idle time', () => {
  const start = vi.fn(() => Promise.resolve(null));
  const view = render(createElement(Scene, { start }));
  observers[0].enter();
  view.unmount();
  vi.runAllTimers();
  expect(start).not.toHaveBeenCalled();
});

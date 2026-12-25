// src/utils/interactionManagerPolyfill.js
// Polyfill for InteractionManager which was removed from React Native core in 0.88+ / Expo SDK 58

import * as ReactNative from 'react-native';

const InteractionManagerPolyfill = {
  runAfterInteractions(task) {
    let handle;
    const promise = new Promise((resolve) => {
      handle = setTimeout(() => {
        try {
          resolve(typeof task === 'function' ? task() : undefined);
        } catch (err) {
          resolve(undefined);
        }
      }, 0);
    });
    return {
      then: promise.then.bind(promise),
      done: (...args) => {
        if (typeof promise.done === 'function') {
          promise.done(...args);
        } else {
          promise.then(...args);
        }
      },
      cancel: () => clearTimeout(handle),
    };
  },
  createInteractionHandle: () => 1,
  clearInteractionHandle: () => {},
  setDeadline: () => {},
  addListener: () => ({ remove: () => {} }),
};

if (typeof global !== 'undefined') {
  global.InteractionManager = InteractionManagerPolyfill;
}

try {
  Object.defineProperty(ReactNative, 'InteractionManager', {
    configurable: true,
    enumerable: true,
    get: () => InteractionManagerPolyfill,
  });
} catch (_) {
  try {
    ReactNative.InteractionManager = InteractionManagerPolyfill;
  } catch (err) {
    // silent
  }
}

export default InteractionManagerPolyfill;

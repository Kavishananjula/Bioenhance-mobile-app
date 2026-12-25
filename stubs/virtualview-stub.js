'use strict';
/**
 * Safe stub for React Native's experimental VirtualView / VirtualArray components.
 *
 * react-native >=0.86 ships these under src/private/components/virtual* as
 * raw Flow-typed codegen specs. Expo's Metro transformer cannot analyze the
 * DirectEventHandler<NativeModeChangeEvent> type, producing:
 *   "Unable to determine event arguments for onModeChange"
 *
 * This stub provides all expected properties so getters on `react-native`
 * (e.g. .default, .VirtualViewMode, .VirtualArray) do not throw
 * "Cannot read properties of null" when evaluated during bundle startup.
 */

const noop = () => null;

const stub = {
  default: noop,
  VirtualViewMode: {},
  VirtualArray: class {},
  unstable_createVirtualCollectionView: noop,
  VirtualView: noop,
  VirtualCollectionView: noop,
};

module.exports = stub;
module.exports.default = noop;
module.exports.VirtualViewMode = {};
module.exports.VirtualArray = class {};

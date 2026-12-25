const { getDefaultConfig } = require('expo/metro-config');
const path = require('path');

const config = getDefaultConfig(__dirname);

// Stub path for experimental RN virtual components (see stubs/virtualview-stub.js)
const VIRTUAL_STUB = path.resolve(__dirname, 'stubs', 'virtualview-stub.js');

config.resolver = {
  ...config.resolver,

  // Ensure local node_modules takes priority over global ones
  nodeModulesPaths: [
    path.resolve(__dirname, 'node_modules'),
  ],

  // Intercept and stub out React Native's experimental VirtualView / VirtualArray
  // modules. These live in react-native/src/private/components/virtual* as raw
  // Flow-typed codegen specs. Expo's Metro transformer cannot resolve the
  // DirectEventHandler<NativeModeChangeEvent> type in them, producing:
  //   "Unable to determine event arguments for onModeChange"
  // Since they are exposed as `unstable_*` APIs in react-native's index.js,
  // stubbing them is safe for apps that don't explicitly use these features.
  resolveRequest: (context, moduleName, platform) => {
    const lower = moduleName.toLowerCase();
    if (
      lower.includes('virtualview') ||
      lower.includes('virtualcollection') ||
      lower.includes('virtualarray')
    ) {
      return { filePath: VIRTUAL_STUB, type: 'sourceFile' };
    }
    return context.resolveRequest(context, moduleName, platform);
  },
};

module.exports = config;

// scripts/patch-interaction-manager.js
const fs = require('fs');
const path = require('path');

const target = path.join(__dirname, '..', 'node_modules', 'react-native', 'index.js');
if (fs.existsSync(target)) {
  let content = fs.readFileSync(target, 'utf8');
  const polyfillDefinition = `const InteractionManagerPolyfill = {
    runAfterInteractions(task) {
      let handle;
      const promise = new Promise((resolve) => {
        handle = setTimeout(() => {
          try { resolve(typeof task === 'function' ? task() : undefined); } catch (_) { resolve(undefined); }
        }, 0);
      });
      return {
        then: promise.then.bind(promise),
        done: (...args) => (typeof promise.done === 'function' ? promise.done(...args) : promise.then(...args)),
        cancel: () => clearTimeout(handle),
      };
    },
    createInteractionHandle: () => 1,
    clearInteractionHandle: () => {},
    setDeadline: () => {},
    addListener: () => ({ remove: () => {} }),
  };
  Object.defineProperty(module.exports, 'InteractionManager', {
    configurable: true,
    enumerable: true,
    writable: true,
    value: InteractionManagerPolyfill,
  });`;

  if (content.includes("if (__DEV__)") && content.includes("InteractionManager")) {
    content = content.replace(
      /if\s*\(__DEV__\)\s*\{\s*[\s\S]*?InteractionManager[\s\S]*?\}\s*\}/,
      polyfillDefinition
    );
    fs.writeFileSync(target, content, 'utf8');
    console.log('✅ InteractionManager patched unconditionally in react-native (DEV + RELEASE)');
  } else if (!content.includes("InteractionManagerPolyfill")) {
    content += '\n' + polyfillDefinition;
    fs.writeFileSync(target, content, 'utf8');
    console.log('✅ InteractionManager added to react-native');
  }
}

// Patch react-native-toast-message AnimatedContainer to never block touches when invisible
const toastContainer = path.join(__dirname, '..', 'node_modules', 'react-native-toast-message', 'lib', 'src', 'components', 'AnimatedContainer.js');
if (fs.existsSync(toastContainer)) {
  let tContent = fs.readFileSync(toastContainer, 'utf8');
  let tChanged = false;
  if (tContent.includes("pointerEvents='box-none' {...panResponder.panHandlers}")) {
    tContent = tContent.replace(
      "pointerEvents='box-none' {...panResponder.panHandlers}",
      "pointerEvents={isVisible ? 'box-none' : 'none'} {...(isVisible ? panResponder.panHandlers : {})}"
    );
    tChanged = true;
  }
  if (tContent.includes("disable,") && !tContent.includes("disable: !isVisible || disable,")) {
    tContent = tContent.replace("disable,", "disable: !isVisible || disable,");
    tChanged = true;
  }
  if (tChanged) {
    fs.writeFileSync(toastContainer, tContent, 'utf8');
    console.log('✅ react-native-toast-message AnimatedContainer patched (touch-friendly on Android)');
  }
}


// Patch async-storage for AGP 9+ / Room
const asyncStorageGradle = path.join(__dirname, '..', 'node_modules', '@react-native-async-storage', 'async-storage', 'android', 'build.gradle');
if (fs.existsSync(asyncStorageGradle)) {
  let gContent = fs.readFileSync(asyncStorageGradle, 'utf8');
  let changed = false;
  if (!gContent.includes('exclude \'**/next/**\'')) {
    gContent = gContent.replace("srcDirs += 'src/javaPackage/java'", "srcDirs += 'src/javaPackage/java'\n                exclude '**/next/**'");
    changed = true;
  }
  if (!gContent.includes('androidx.room:room-runtime:2.6.1')) {
    gContent = gContent.replace("dependencies {", "dependencies {\n    compileOnly 'androidx.room:room-runtime:2.6.1'\n    compileOnly 'androidx.room:room-ktx:2.6.1'");
    changed = true;
  }
  if (changed) {
    fs.writeFileSync(asyncStorageGradle, gContent, 'utf8');
    console.log('✅ @react-native-async-storage/async-storage build.gradle patched');
  }
}

// Patch CMakeLists for Windows Ninja mkdir bug
const workletsCmake = path.join(__dirname, '..', 'node_modules', 'react-native-worklets', 'android', 'CMakeLists.txt');
if (fs.existsSync(workletsCmake)) {
  let wContent = fs.readFileSync(workletsCmake, 'utf8');
  if (!wContent.includes('file(MAKE_DIRECTORY "${CMAKE_CURRENT_BINARY_DIR}/CMakeFiles/worklets.dir/${ninja_dir}")')) {
    wContent = wContent.replace(
      'add_library(worklets SHARED ${WORKLETS_COMMON_CPP_SOURCES}\n                            ${WORKLETS_ANDROID_CPP_SOURCES})',
      'add_library(worklets SHARED ${WORKLETS_COMMON_CPP_SOURCES}\n                            ${WORKLETS_ANDROID_CPP_SOURCES})\n\nforeach(src ${WORKLETS_COMMON_CPP_SOURCES} ${WORKLETS_ANDROID_CPP_SOURCES})\n  get_filename_component(src_dir "${src}" DIRECTORY)\n  string(REGEX REPLACE "^([A-Za-z]):" "\\\\1_" ninja_dir "${src_dir}")\n  file(MAKE_DIRECTORY "${CMAKE_CURRENT_BINARY_DIR}/CMakeFiles/worklets.dir/${ninja_dir}")\nendforeach()'
    );
    fs.writeFileSync(workletsCmake, wContent, 'utf8');
    console.log('✅ react-native-worklets CMakeLists patched');
  }
}



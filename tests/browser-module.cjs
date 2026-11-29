const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

function browserModules(...files) {
  return browserModulesWithGlobals({}, ...files);
}

function browserModulesWithGlobals(globals, ...files) {
  const window = { AbortController, ...globals };
  window.window = window;
  const context = vm.createContext(window);
  for (const file of files) {
    const source = fs.readFileSync(path.join(__dirname, '..', 'dist', file), 'utf8');
    vm.runInContext(source, context, { filename: file });
  }
  return window;
}

function memoryStorage() {
  const contents = new Map();
  return {
    getItem: key => contents.get(key) ?? null,
    setItem: (key, value) => contents.set(key, String(value))
  };
}

// Match the shape of saved data without comparing prototypes across VM contexts.
const snapshot = value => JSON.parse(JSON.stringify(value));

module.exports = { browserModules, browserModulesWithGlobals, memoryStorage, snapshot };

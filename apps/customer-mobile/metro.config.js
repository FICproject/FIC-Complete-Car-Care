const path = require('path');
const { getDefaultConfig, mergeConfig } = require('@react-native/metro-config');

const rootDir = path.resolve(__dirname, '../..');

module.exports = mergeConfig(getDefaultConfig(__dirname), {
  watchFolders: [path.resolve(rootDir, 'node_modules/react')],
  resolver: {
    nodeModulesPaths: [
      path.resolve(__dirname, 'node_modules'),
      path.resolve(rootDir, 'node_modules'),
    ],
  },
});

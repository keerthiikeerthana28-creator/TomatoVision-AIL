
const { getDefaultConfig } = require('expo/metro-config');

const config = getDefaultConfig(__dirname);

// Allow Expo to bundle ONNX model files.
config.resolver.assetExts.push('onnx');

module.exports = config;

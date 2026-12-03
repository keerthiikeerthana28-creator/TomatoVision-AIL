
const {
  withDangerousMod,
} = require('expo/config-plugins');

const fs = require('fs');
const path = require('path');

const withOnnxAssets = (config) => {
  return withDangerousMod(config, [
    'android',
    async (config) => {
      const source = path.join(
        config.modRequest.projectRoot,
        'assets',
        'best.onnx'
      );

      const destination = path.join(
        config.modRequest.platformProjectRoot,
        'app',
        'src',
        'main',
        'assets',
        'best.onnx'
      );

      fs.mkdirSync(path.dirname(destination), {
        recursive: true
      });

      fs.copyFileSync(source, destination);

      return config;
    }
  ]);
};

module.exports = withOnnxAssets;

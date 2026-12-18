const path = require('path');
const { getDefaultConfig } = require('expo/metro-config');

const projectRoot = __dirname;
const coreRoot = path.resolve(projectRoot, '../packages/core');
const curriculumRoot = path.resolve(projectRoot, '../data/units');
const coreEntry = path.join(coreRoot, 'src/index.ts');

const config = getDefaultConfig(projectRoot);

// @manabu/core is TypeScript source outside the Expo project; Metro must watch it and
// resolve its dependencies (ts-fsrs, zod) from the mobile app's own node_modules.
// The Dojo imports the shared curriculum JSON from the repo root; release bundles fail to resolve it unless it is watched.
config.watchFolders = [...(config.watchFolders ?? []), coreRoot, curriculumRoot];
config.resolver.nodeModulesPaths = [path.join(projectRoot, 'node_modules')];

const defaultResolveRequest = config.resolver.resolveRequest;
config.resolver.resolveRequest = (context, moduleName, platform) => {
  if (moduleName === '@manabu/core') return { type: 'sourceFile', filePath: coreEntry };
  return (defaultResolveRequest ?? context.resolveRequest)(context, moduleName, platform);
};

module.exports = config;

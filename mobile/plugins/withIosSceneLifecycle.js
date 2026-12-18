const fs = require('fs');
const path = require('path');
const { withInfoPlist, withDangerousMod } = require('@expo/config-plugins');

// Apps built with the iOS 27 SDK abort at launch unless they adopt the UIScene life cycle.
// Expo SDK 57 ships ExpoAppSceneDelegate but its prebuild template does not use it yet.
const SCENE_DELEGATE_SOURCE = `
class SceneDelegate: ExpoAppSceneDelegate {}
`;

const WINDOW_BOOTSTRAP = /\n#if os\(iOS\) \|\| os\(tvOS\)\n    window = UIWindow\(frame: UIScreen\.main\.bounds\)\n    factory\.startReactNative\(\n      withModuleName: "main",\n      in: window,\n      launchOptions: launchOptions\)\n#endif\n/;

function withSceneManifest(config) {
  return withInfoPlist(config, (mod) => {
    mod.modResults.UIApplicationSceneManifest = {
      UIApplicationSupportsMultipleScenes: false,
      UISceneConfigurations: {
        UIWindowSceneSessionRoleApplication: [
          {
            UISceneConfigurationName: 'Default Configuration',
            UISceneDelegateClassName: '$(PRODUCT_MODULE_NAME).SceneDelegate',
          },
        ],
      },
    };
    return mod;
  });
}

function withSceneAppDelegate(config) {
  return withDangerousMod(config, [
    'ios',
    (mod) => {
      const appDelegatePath = path.join(
        mod.modRequest.platformProjectRoot,
        mod.modRequest.projectName,
        'AppDelegate.swift',
      );
      let source = fs.readFileSync(appDelegatePath, 'utf8');
      if (source.includes('SceneDelegate')) return mod;
      if (!WINDOW_BOOTSTRAP.test(source)) {
        throw new Error('withIosSceneLifecycle: AppDelegate.swift template changed; update the plugin');
      }
      source = source
        .replace('class AppDelegate: ExpoAppDelegate {', 'class AppDelegate: ExpoAppDelegate, ExpoReactNativeFactoryProvider {')
        .replace(WINDOW_BOOTSTRAP, '\n');
      fs.writeFileSync(appDelegatePath, source + SCENE_DELEGATE_SOURCE);
      return mod;
    },
  ]);
}

module.exports = (config) => withSceneAppDelegate(withSceneManifest(config));

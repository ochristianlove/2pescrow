const { withAppDelegate, withInfoPlist } = require("@expo/config-plugins");

const SCENE_DECLARATIONS = `
@interface SceneDelegate : UIResponder <UIWindowSceneDelegate>
@property (nonatomic, strong) UIWindow *window;
@end

@interface AppDelegate ()
@property (nonatomic, copy) NSDictionary *storedLaunchOptions;
@end
`;

const SCENE_CONFIG_METHOD = `
// Adopt UIScene lifecycle (required by iOS 27 / iPadOS 27 SDK)
- (UISceneConfiguration *)application:(UIApplication *)application
configurationForConnectingSceneSession:(UISceneSession *)connectingSceneSession
                              options:(UISceneConnectionOptions *)options API_AVAILABLE(ios(13.0))
{
  UISceneConfiguration *config = [[UISceneConfiguration alloc] initWithName:@"Default Configuration"
                                                               sessionRole:connectingSceneSession.role];
  config.delegateClass = [SceneDelegate class];
  return config;
}
`;

const SCENE_DELEGATE_IMPL = `
@implementation SceneDelegate

- (void)scene:(UIScene *)scene
willConnectToSession:(UISceneSession *)session
      options:(UISceneConnectionOptions *)connectionOptions
{
  if (![scene isKindOfClass:[UIWindowScene class]]) {
    return;
  }

  UIWindowScene *windowScene = (UIWindowScene *)scene;
  AppDelegate *appDelegate = (AppDelegate *)UIApplication.sharedApplication.delegate;
  if (!appDelegate || !appDelegate.rootViewFactory) {
    return;
  }

  NSMutableDictionary *mergedLaunchOptions = appDelegate.storedLaunchOptions
    ? [appDelegate.storedLaunchOptions mutableCopy]
    : [NSMutableDictionary dictionary];

  UIOpenURLContext *initialURLContext = connectionOptions.URLContexts.anyObject;
  NSURL *initialURL = initialURLContext.URL;

  NSUserActivity *initialUserActivity = nil;
  for (NSUserActivity *activity in connectionOptions.userActivities) {
    if ([activity.activityType isEqualToString:NSUserActivityTypeBrowsingWeb] && activity.webpageURL) {
      initialUserActivity = activity;
      break;
    }
  }
  if (!initialUserActivity) {
    initialUserActivity = connectionOptions.userActivities.anyObject;
  }

  if (initialURL && !mergedLaunchOptions[UIApplicationLaunchOptionsURLKey]) {
    mergedLaunchOptions[UIApplicationLaunchOptionsURLKey] = initialURL;
  }
  if (
    initialUserActivity &&
    [initialUserActivity.activityType isEqualToString:NSUserActivityTypeBrowsingWeb] &&
    initialUserActivity.webpageURL &&
    !mergedLaunchOptions[UIApplicationLaunchOptionsUserActivityDictionaryKey]
  ) {
    mergedLaunchOptions[UIApplicationLaunchOptionsUserActivityDictionaryKey] = @{
      UIApplicationLaunchOptionsUserActivityTypeKey: initialUserActivity.activityType,
      @"UIApplicationLaunchOptionsUserActivityKey": initialUserActivity,
    };
  }

  if (initialURL) {
    NSMutableDictionary<UIApplicationOpenURLOptionsKey, id> *urlOptions = [NSMutableDictionary dictionary];
    if (initialURLContext.options.sourceApplication) {
      urlOptions[UIApplicationOpenURLOptionsSourceApplicationKey] = initialURLContext.options.sourceApplication;
    }
    if (initialURLContext.options.annotation) {
      urlOptions[UIApplicationOpenURLOptionsAnnotationKey] = initialURLContext.options.annotation;
    }
    urlOptions[UIApplicationOpenURLOptionsOpenInPlaceKey] = @(initialURLContext.options.openInPlace);
    [appDelegate application:UIApplication.sharedApplication openURL:initialURL options:urlOptions];
  } else if (initialUserActivity) {
    [appDelegate application:UIApplication.sharedApplication
        continueUserActivity:initialUserActivity
          restorationHandler:^(NSArray<id<UIUserActivityRestoring>> * _Nullable restorableObjects) {}];
  }

  UIView *rootView = [appDelegate.rootViewFactory viewWithModuleName:appDelegate.moduleName
                                                   initialProperties:appDelegate.initialProps
                                                       launchOptions:mergedLaunchOptions];
  UIWindow *window = [[UIWindow alloc] initWithWindowScene:windowScene];
  UIViewController *rootViewController = [appDelegate createRootViewController];
  [appDelegate setRootView:rootView toRootViewController:rootViewController];
  window.rootViewController = rootViewController;

  self.window = window;
  appDelegate.window = window;
  [window makeKeyAndVisible];
}

- (void)scene:(UIScene *)scene openURLContexts:(NSSet<UIOpenURLContext *> *)URLContexts
{
  AppDelegate *appDelegate = (AppDelegate *)UIApplication.sharedApplication.delegate;
  if (!appDelegate) {
    return;
  }
  for (UIOpenURLContext *context in URLContexts) {
    NSMutableDictionary<UIApplicationOpenURLOptionsKey, id> *options = [NSMutableDictionary dictionary];
    if (context.options.sourceApplication) {
      options[UIApplicationOpenURLOptionsSourceApplicationKey] = context.options.sourceApplication;
    }
    if (context.options.annotation) {
      options[UIApplicationOpenURLOptionsAnnotationKey] = context.options.annotation;
    }
    options[UIApplicationOpenURLOptionsOpenInPlaceKey] = @(context.options.openInPlace);
    [appDelegate application:UIApplication.sharedApplication openURL:context.URL options:options];
  }
}

- (void)scene:(UIScene *)scene continueUserActivity:(NSUserActivity *)userActivity
{
  AppDelegate *appDelegate = (AppDelegate *)UIApplication.sharedApplication.delegate;
  if (!appDelegate) {
    return;
  }
  [appDelegate application:UIApplication.sharedApplication
      continueUserActivity:userActivity
        restorationHandler:^(NSArray<id<UIUserActivityRestoring>> * _Nullable restorableObjects) {}];
}

- (void)sceneDidBecomeActive:(UIScene *)scene
{
  AppDelegate *appDelegate = (AppDelegate *)UIApplication.sharedApplication.delegate;
  if ([appDelegate respondsToSelector:@selector(applicationDidBecomeActive:)]) {
    [appDelegate applicationDidBecomeActive:UIApplication.sharedApplication];
  }
}

- (void)sceneWillResignActive:(UIScene *)scene
{
  AppDelegate *appDelegate = (AppDelegate *)UIApplication.sharedApplication.delegate;
  if ([appDelegate respondsToSelector:@selector(applicationWillResignActive:)]) {
    [appDelegate applicationWillResignActive:UIApplication.sharedApplication];
  }
}

- (void)sceneDidEnterBackground:(UIScene *)scene
{
  AppDelegate *appDelegate = (AppDelegate *)UIApplication.sharedApplication.delegate;
  if ([appDelegate respondsToSelector:@selector(applicationDidEnterBackground:)]) {
    [appDelegate applicationDidEnterBackground:UIApplication.sharedApplication];
  }
}

- (void)sceneWillEnterForeground:(UIScene *)scene
{
  AppDelegate *appDelegate = (AppDelegate *)UIApplication.sharedApplication.delegate;
  if ([appDelegate respondsToSelector:@selector(applicationWillEnterForeground:)]) {
    [appDelegate applicationWillEnterForeground:UIApplication.sharedApplication];
  }
}

- (void)windowScene:(UIWindowScene *)windowScene
didUpdateCoordinateSpace:(id<UICoordinateSpace>)previousCoordinateSpace
interfaceOrientation:(UIInterfaceOrientation)previousInterfaceOrientation
     traitCollection:(UITraitCollection *)previousTraitCollection
{
  AppDelegate *appDelegate = (AppDelegate *)UIApplication.sharedApplication.delegate;
  if ([appDelegate respondsToSelector:@selector(windowScene:didUpdateCoordinateSpace:interfaceOrientation:traitCollection:)]) {
    [(id<UIWindowSceneDelegate>)appDelegate windowScene:windowScene
                               didUpdateCoordinateSpace:previousCoordinateSpace
                                   interfaceOrientation:previousInterfaceOrientation
                                        traitCollection:previousTraitCollection];
  }
}

@end
`;

function patchObjCAppDelegate(contents) {
  if (contents.includes("@implementation SceneDelegate")) {
    return contents;
  }

  const implAnchor = "@implementation AppDelegate";
  if (!contents.includes(implAnchor)) {
    throw new Error("withIosSceneLifecycle: could not find '@implementation AppDelegate' in AppDelegate.mm");
  }

  let updated = contents.replace(implAnchor, `${SCENE_DECLARATIONS}\n${implAnchor}`);

  const superLaunchPattern = /return\s+\[super\s+application:application\s+didFinishLaunchingWithOptions:launchOptions\];/;
  if (!superLaunchPattern.test(updated)) {
    throw new Error("withIosSceneLifecycle: could not find super didFinishLaunchingWithOptions call in AppDelegate.mm");
  }

  updated = updated.replace(
    superLaunchPattern,
    [
      "self.automaticallyLoadReactNativeWindow = NO;",
      "  self.storedLaunchOptions = launchOptions;",
      "",
      "  return [super application:application didFinishLaunchingWithOptions:launchOptions];",
    ].join("\n")
  );

  const lastEndIndex = updated.lastIndexOf("@end");
  if (lastEndIndex === -1) {
    throw new Error("withIosSceneLifecycle: could not find '@end' in AppDelegate.mm");
  }

  updated =
    updated.slice(0, lastEndIndex) +
    SCENE_CONFIG_METHOD +
    "\n@end\n" +
    SCENE_DELEGATE_IMPL +
    updated.slice(lastEndIndex + "@end".length);

  return updated;
}

/**
 * Adopts the UIKit UIScene lifecycle (UIApplicationSceneManifest + SceneDelegate)
 * required on iOS 27 / iPadOS 27 when building with the iOS 27 SDK.
 *
 * Without this, apps built with Xcode 27+ crash immediately on launch inside
 * `___UIApplicationEvaluateRuntimeIssueForNoSceneLifecycleAdoption_block_invoke`.
 */
function withIosSceneLifecycle(config) {
  config = withInfoPlist(config, (modConfig) => {
    modConfig.modResults.UIApplicationSceneManifest = {
      UIApplicationSupportsMultipleScenes: false,
      UISceneConfigurations: {
        UIWindowSceneSessionRoleApplication: [
          {
            UISceneConfigurationName: "Default Configuration",
            UISceneDelegateClassName: "SceneDelegate",
          },
        ],
      },
    };
    return modConfig;
  });

  config = withAppDelegate(config, (modConfig) => {
    if (modConfig.modResults.language !== "objcpp" && modConfig.modResults.language !== "objc") {
      throw new Error(
        `withIosSceneLifecycle: expected Objective-C(++) AppDelegate, got '${modConfig.modResults.language}'`
      );
    }
    modConfig.modResults.contents = patchObjCAppDelegate(modConfig.modResults.contents);
    return modConfig;
  });

  return config;
}

module.exports = withIosSceneLifecycle;
module.exports.patchObjCAppDelegate = patchObjCAppDelegate;

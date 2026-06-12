import ExpoModulesCore
import WidgetKit

/// Where the app and the widget meet. The widget's `TimelineProvider` reads the
/// same suite and key — keep these in sync with `targets/widget/`.
let appGroupId = "group.com.botavia.app"
let dueSnapshotKey = "dueSnapshot"

internal final class AppGroupUnavailableException: Exception {
  override var reason: String {
    "App Group \(appGroupId) is unavailable — check the app's entitlements"
  }
}

public class BotaviaWidgetModule: Module {
  public func definition() -> ModuleDefinition {
    Name("BotaviaWidget")

    // Hand the serialized due-today snapshot to the widget and redraw it.
    Function("setDueSnapshot") { (json: String) in
      guard let defaults = UserDefaults(suiteName: appGroupId) else {
        throw AppGroupUnavailableException()
      }
      defaults.set(json, forKey: dueSnapshotKey)
      WidgetCenter.shared.reloadAllTimelines()
    }
  }
}

import SwiftUI
import WidgetKit

// MARK: - Palette

/// Token colors, programmatic because the extension target's asset catalog
/// does not reliably compile under the synchronized-folder setup. Hex values
/// mirror `src/theme/tokens.ts`; dark variants are provisional until the app's
/// dark theme lands — sync both when it does.
private func adaptive(light: UInt32, dark: UInt32) -> Color {
  func uiColor(_ hex: UInt32) -> UIColor {
    UIColor(
      red: CGFloat((hex >> 16) & 0xFF) / 255,
      green: CGFloat((hex >> 8) & 0xFF) / 255,
      blue: CGFloat(hex & 0xFF) / 255,
      alpha: 1
    )
  }
  return Color(
    UIColor { traits in
      traits.userInterfaceStyle == .dark ? uiColor(dark) : uiColor(light)
    })
}

enum Palette {
  static let paper = adaptive(light: 0xF5F2EA, dark: 0x20231F)
  static let ink = adaptive(light: 0x2B312A, dark: 0xECEDE8)
  static let inkMuted = adaptive(light: 0x6E7268, dark: 0xA9ACA1)
  static let canopy = adaptive(light: 0x3F6B4E, dark: 0x8FB596)
  static let amber = adaptive(light: 0xC18A3E, dark: 0xD8A75F)  // due today
  static let brick = adaptive(light: 0xA24B3C, dark: 0xC97A68)  // overdue
}

// MARK: - Shared contract

/// Where the app and the widget meet. The Expo Module in
/// `modules/botavia-widget` writes this suite/key; the JSON shape is defined in
/// `src/scheduling/widget-snapshot.ts`. Keep all three in sync.
private let appGroupId = "group.com.botavia.app"
private let dueSnapshotKey = "dueSnapshot"

struct SnapshotPlant: Decodable, Identifiable {
  let id: String
  let name: String
  let nextDueAt: Date
}

struct DueSnapshot: Decodable {
  let generatedAt: Date
  let dueCount: Int
  let plants: [SnapshotPlant]
  let nextUpcomingAt: Date?
}

/// JS `toISOString()` emits fractional seconds, which the stock `.iso8601`
/// strategy rejects — decode with an explicit formatter.
private let isoFormatter: ISO8601DateFormatter = {
  let formatter = ISO8601DateFormatter()
  formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
  return formatter
}()

func loadSnapshot() -> DueSnapshot? {
  guard
    let defaults = UserDefaults(suiteName: appGroupId),
    let data = defaults.string(forKey: dueSnapshotKey)?.data(using: .utf8)
  else { return nil }

  let decoder = JSONDecoder()
  decoder.dateDecodingStrategy = .custom { decoder in
    let value = try decoder.singleValueContainer().decode(String.self)
    guard let date = isoFormatter.date(from: value) else {
      throw DecodingError.dataCorrupted(
        .init(codingPath: decoder.codingPath, debugDescription: "Not an ISO 8601 date: \(value)")
      )
    }
    return date
  }
  return try? decoder.decode(DueSnapshot.self, from: data)
}

/// Whole calendar days from `now` to `date`; negative when overdue.
/// Mirrors `daysUntilDue` in the app's scheduling engine.
func daysUntil(_ date: Date, from now: Date) -> Int {
  let calendar = Calendar.current
  let start = calendar.startOfDay(for: now)
  let end = calendar.startOfDay(for: date)
  return calendar.dateComponents([.day], from: start, to: end).day ?? 0
}

// MARK: - Timeline

struct DueEntry: TimelineEntry {
  let date: Date
  let snapshot: DueSnapshot?
}

extension DueSnapshot {
  /// Gallery/placeholder data — never shown on a configured home screen.
  static let sample = DueSnapshot(
    generatedAt: .now,
    dueCount: 2,
    plants: [
      SnapshotPlant(id: "sample-1", name: "Monstera", nextDueAt: .now),
      SnapshotPlant(id: "sample-2", name: "Boston fern", nextDueAt: .now - 86_400),
    ],
    nextUpcomingAt: nil
  )
}

struct DueTodayProvider: TimelineProvider {
  func placeholder(in _: Context) -> DueEntry {
    DueEntry(date: .now, snapshot: .sample)
  }

  func getSnapshot(in context: Context, completion: @escaping (DueEntry) -> Void) {
    let snapshot = context.isPreview ? .sample : loadSnapshot()
    completion(DueEntry(date: .now, snapshot: snapshot))
  }

  func getTimeline(in _: Context, completion: @escaping (Timeline<DueEntry>) -> Void) {
    // One entry now; ask for a reload at the next local midnight so "today"
    // and overdue-day labels roll over even if the app never opens. The app
    // also reloads timelines on every snapshot push.
    let now = Date()
    let nextMidnight = Calendar.current.startOfDay(for: now).addingTimeInterval(86_400)
    let timeline = Timeline(
      entries: [DueEntry(date: now, snapshot: loadSnapshot())],
      policy: .after(nextMidnight)
    )
    completion(timeline)
  }
}

// MARK: - Views

private func dueLabel(for plant: SnapshotPlant, now: Date) -> (text: String, color: Color) {
  let days = daysUntil(plant.nextDueAt, from: now)
  if days < 0 {
    let unit = days == -1 ? "day" : "days"
    return ("\(-days) \(unit) over", Palette.brick)
  }
  return ("Today", Palette.amber)
}

private func nextUpcomingText(_ date: Date, now: Date) -> String {
  let days = daysUntil(date, from: now)
  switch days {
  case ..<1: return "Next watering today"
  case 1: return "Next watering tomorrow"
  default: return "Next watering in \(days) days"
  }
}

struct WidgetHeader: View {
  var body: some View {
    HStack(spacing: 4) {
      Image(systemName: "drop.fill")
        .font(.caption2)
        .foregroundStyle(Palette.canopy)
      Text("Water today")
        .font(.caption)
        .fontWeight(.medium)
        .foregroundStyle(Palette.inkMuted)
      Spacer(minLength: 0)
    }
  }
}

struct AllWateredView: View {
  let snapshot: DueSnapshot?
  let now: Date

  var body: some View {
    VStack(alignment: .leading, spacing: 4) {
      Spacer(minLength: 0)
      Image(systemName: "leaf.fill")
        .font(.title3)
        .foregroundStyle(Palette.canopy)
      Text("All watered")
        .font(.headline)
        .foregroundStyle(Palette.ink)
      if let next = snapshot?.nextUpcomingAt {
        Text(nextUpcomingText(next, now: now))
          .font(.caption2)
          .foregroundStyle(Palette.inkMuted)
      }
      Spacer(minLength: 0)
    }
    .frame(maxWidth: .infinity, alignment: .leading)
  }
}

struct SmallDueView: View {
  let snapshot: DueSnapshot
  let now: Date

  var body: some View {
    VStack(alignment: .leading, spacing: 2) {
      WidgetHeader()
      Spacer(minLength: 0)
      Text("\(snapshot.dueCount)")
        .font(.system(size: 34, weight: .bold, design: .rounded))
        .foregroundStyle(Palette.ink)
      Text(snapshot.dueCount == 1 ? "plant needs water" : "plants need water")
        .font(.caption2)
        .foregroundStyle(Palette.inkMuted)
      if let first = snapshot.plants.first {
        Text(first.name)
          .font(.caption)
          .fontWeight(.medium)
          .foregroundStyle(Palette.canopy)
          .lineLimit(1)
      }
    }
    .frame(maxWidth: .infinity, alignment: .leading)
  }
}

struct MediumDueView: View {
  let snapshot: DueSnapshot
  let now: Date

  private var visiblePlants: [SnapshotPlant] {
    Array(snapshot.plants.prefix(3))
  }

  var body: some View {
    VStack(alignment: .leading, spacing: 6) {
      WidgetHeader()
      ForEach(visiblePlants) { plant in
        Link(destination: URL(string: "botavia://plant/\(plant.id)")!) {
          HStack {
            Text(plant.name)
              .font(.footnote)
              .fontWeight(.medium)
              .foregroundStyle(Palette.ink)
              .lineLimit(1)
            Spacer(minLength: 8)
            let label = dueLabel(for: plant, now: now)
            Text(label.text)
              .font(.caption2)
              .foregroundStyle(label.color)
          }
        }
      }
      if snapshot.dueCount > visiblePlants.count {
        Text("+\(snapshot.dueCount - visiblePlants.count) more")
          .font(.caption2)
          .foregroundStyle(Palette.inkMuted)
      }
      Spacer(minLength: 0)
    }
    .frame(maxWidth: .infinity, maxHeight: .infinity, alignment: .topLeading)
  }
}

struct DueTodayView: View {
  @Environment(\.widgetFamily) private var family
  let entry: DueEntry

  var body: some View {
    Group {
      if let snapshot = entry.snapshot, snapshot.dueCount > 0 {
        if family == .systemMedium {
          MediumDueView(snapshot: snapshot, now: entry.date)
        } else {
          SmallDueView(snapshot: snapshot, now: entry.date)
        }
      } else {
        AllWateredView(snapshot: entry.snapshot, now: entry.date)
      }
    }
    .widgetURL(URL(string: "botavia://"))
  }
}

// MARK: - Widget

struct DueTodayWidget: Widget {
  let kind = "BotaviaDueToday"

  var body: some WidgetConfiguration {
    StaticConfiguration(kind: kind, provider: DueTodayProvider()) { entry in
      DueTodayView(entry: entry)
        .containerBackground(for: .widget) {
          Palette.paper
        }
    }
    .configurationDisplayName("Water today")
    .description("The plants that need water now.")
    .supportedFamilies([.systemSmall, .systemMedium])
  }
}

@main
struct BotaviaWidgetBundle: WidgetBundle {
  var body: some Widget {
    DueTodayWidget()
  }
}

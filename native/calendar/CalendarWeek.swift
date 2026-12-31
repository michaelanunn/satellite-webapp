import AppKit
import EventKit
import Foundation

struct CalendarPayload: Encodable {
  var authorized: Bool
  var status: String
  var message: String?
  var events: [EventPayload]
}

struct EventPayload: Encodable {
  var id: String
  var title: String
  var start: String
  var end: String
  var allDay: Bool
  var calendar: String
  var calendarId: String
  var color: String
  var location: String?
  var notes: String
}

struct CalendarListPayload: Encodable {
  var authorized: Bool
  var status: String
  var message: String?
  var calendars: [CalendarInfo]
}

struct CalendarInfo: Encodable {
  var id: String
  var title: String
  var color: String
  var writable: Bool
}

struct MutationPayload: Encodable {
  var ok: Bool
  var id: String?
  var message: String?
}

struct EventWrite: Decodable {
  var id: String?
  var title: String
  var start: String
  var end: String
  var allDay: Bool?
  var calendarId: String?
  var notes: String?
  var location: String?
}

final class CalendarAppDelegate: NSObject, NSApplicationDelegate {
  func applicationDidFinishLaunching(_ notification: Notification) {
    NSApp.activate(ignoringOtherApps: true)
    CalendarWeek.run()
    NSApp.terminate(nil)
  }
}

@main
enum CalendarWeek {
  static func main() {
    let app = NSApplication.shared
    let delegate = CalendarAppDelegate()
    app.delegate = delegate
    app.setActivationPolicy(.accessory)
    app.run()
  }

  static func run() {
    let args = Array(CommandLine.arguments.dropFirst())
    if args.contains("--calendars") {
      listCalendars()
      return
    }
    if args.contains("--create") {
      createEvent()
      return
    }
    if args.contains("--update") {
      updateEvent()
      return
    }
    if args.contains("--delete") {
      deleteEvent(id: value(after: "--id", in: args))
      return
    }

    guard let start = value(after: "--start", in: args),
      let end = value(after: "--end", in: args),
      let startDate = parseDay(start),
      let endDate = parseDay(end)
    else {
      fail("Pass --start YYYY-MM-DD and --end YYYY-MM-DD.")
    }

    let store = EKEventStore()
    let access = requestAccess(store)
    guard access.granted else {
      write(
        CalendarPayload(
          authorized: false,
          status: access.status,
          message: access.message,
          events: []
        )
      )
      return
    }

    let predicate = store.predicateForEvents(withStart: startDate, end: endDate, calendars: nil)
    let events = store.events(matching: predicate).sorted { $0.startDate < $1.startDate }
    let formatter = isoFormatter()

    write(
      CalendarPayload(
        authorized: true,
        status: "authorized",
        message: nil,
        events: events.map { eventPayload($0, formatter: formatter) }
      )
    )
  }

  static func listCalendars() {
    let store = EKEventStore()
    let access = requestAccess(store)
    guard access.granted else {
      write(
        CalendarListPayload(
          authorized: false,
          status: access.status,
          message: access.message,
          calendars: []
        )
      )
      return
    }

    let calendars = store.calendars(for: .event).sorted { $0.title < $1.title }
    write(
      CalendarListPayload(
        authorized: true,
        status: "authorized",
        message: nil,
        calendars: calendars.map { calendar in
          CalendarInfo(
            id: calendar.calendarIdentifier,
            title: calendar.title,
            color: hex(from: calendar),
            writable: calendar.allowsContentModifications
          )
        }
      )
    )
  }

  static func createEvent() {
    let store = EKEventStore()
    let access = requestAccess(store)
    guard access.granted else {
      write(MutationPayload(ok: false, id: nil, message: access.message))
      return
    }
    guard let payload = readWrite() else {
      write(MutationPayload(ok: false, id: nil, message: "Could not read the event."))
      return
    }
    guard let start = parseISO(payload.start), let end = parseISO(payload.end) else {
      write(MutationPayload(ok: false, id: nil, message: "Event times must be ISO-8601."))
      return
    }

    let event = EKEvent(eventStore: store)
    apply(payload, to: event, start: start, end: end, store: store)
    do {
      try store.save(event, span: .thisEvent, commit: true)
      write(MutationPayload(ok: true, id: event.eventIdentifier, message: nil))
    } catch {
      write(MutationPayload(ok: false, id: nil, message: error.localizedDescription))
    }
  }

  static func updateEvent() {
    let store = EKEventStore()
    let access = requestAccess(store)
    guard access.granted else {
      write(MutationPayload(ok: false, id: nil, message: access.message))
      return
    }
    guard let payload = readWrite(), let id = payload.id, let event = store.event(withIdentifier: id) else {
      write(MutationPayload(ok: false, id: nil, message: "Could not find that event."))
      return
    }
    guard let start = parseISO(payload.start), let end = parseISO(payload.end) else {
      write(MutationPayload(ok: false, id: nil, message: "Event times must be ISO-8601."))
      return
    }

    apply(payload, to: event, start: start, end: end, store: store)
    do {
      try store.save(event, span: .thisEvent, commit: true)
      write(MutationPayload(ok: true, id: event.eventIdentifier ?? id, message: nil))
    } catch {
      write(MutationPayload(ok: false, id: nil, message: error.localizedDescription))
    }
  }

  static func deleteEvent(id: String?) {
    let store = EKEventStore()
    let access = requestAccess(store)
    guard access.granted else {
      write(MutationPayload(ok: false, id: nil, message: access.message))
      return
    }
    guard let id, let event = store.event(withIdentifier: id) else {
      write(MutationPayload(ok: false, id: nil, message: "Could not find that event."))
      return
    }
    do {
      try store.remove(event, span: .thisEvent, commit: true)
      write(MutationPayload(ok: true, id: id, message: nil))
    } catch {
      write(MutationPayload(ok: false, id: nil, message: error.localizedDescription))
    }
  }

  static func apply(_ payload: EventWrite, to event: EKEvent, start: Date, end: Date, store: EKEventStore) {
    event.title = payload.title
    event.startDate = start
    event.endDate = end
    event.isAllDay = payload.allDay ?? false
    event.notes = payload.notes
    event.location = payload.location
    if let calendarId = payload.calendarId, let calendar = store.calendar(withIdentifier: calendarId) {
      event.calendar = calendar
    } else if event.calendar == nil {
      event.calendar = store.defaultCalendarForNewEvents
    }
  }

  static func eventPayload(_ event: EKEvent, formatter: ISO8601DateFormatter) -> EventPayload {
    EventPayload(
      id: event.eventIdentifier ?? UUID().uuidString,
      title: event.title ?? "",
      start: formatter.string(from: event.startDate),
      end: formatter.string(from: event.endDate),
      allDay: event.isAllDay,
      calendar: event.calendar.title,
      calendarId: event.calendar.calendarIdentifier,
      color: hex(from: event.calendar),
      location: event.location,
      notes: event.notes ?? ""
    )
  }

  static func requestAccess(_ store: EKEventStore) -> (granted: Bool, status: String, message: String?) {
    let semaphore = DispatchSemaphore(value: 0)
    var granted = false
    var message: String?

    if #available(macOS 14.0, *) {
      store.requestFullAccessToEvents { ok, error in
        granted = ok
        message = error?.localizedDescription
        semaphore.signal()
      }
    } else {
      store.requestAccess(to: .event) { ok, error in
        granted = ok
        message = error?.localizedDescription
        semaphore.signal()
      }
    }

    while semaphore.wait(timeout: .now()) == .timedOut {
      RunLoop.current.run(mode: .default, before: Date(timeIntervalSinceNow: 0.05))
    }

    let status: String
    if #available(macOS 14.0, *) {
      switch EKEventStore.authorizationStatus(for: .event) {
      case .fullAccess, .authorized: status = "authorized"
      case .writeOnly: status = "writeOnly"
      case .denied: status = "denied"
      case .restricted: status = "restricted"
      case .notDetermined: status = "notDetermined"
      @unknown default: status = "unknown"
      }
    } else {
      switch EKEventStore.authorizationStatus(for: .event) {
      case .authorized: status = "authorized"
      case .denied: status = "denied"
      case .restricted: status = "restricted"
      case .notDetermined: status = "notDetermined"
      default: status = "unknown"
      }
    }

    if granted { return (true, "authorized", nil) }
    return (
      false,
      status,
      message ?? "Calendar access is required to show and edit events."
    )
  }

  static func parseDay(_ iso: String) -> Date? {
    let parts = iso.split(separator: "-").compactMap { Int($0) }
    guard parts.count == 3 else { return nil }
    var components = DateComponents()
    components.year = parts[0]
    components.month = parts[1]
    components.day = parts[2]
    return Calendar.current.date(from: components)
  }

  static func parseISO(_ value: String) -> Date? {
    let withFrac = ISO8601DateFormatter()
    withFrac.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
    if let date = withFrac.date(from: value) { return date }
    let plain = ISO8601DateFormatter()
    plain.formatOptions = [.withInternetDateTime]
    return plain.date(from: value)
  }

  static func isoFormatter() -> ISO8601DateFormatter {
    let formatter = ISO8601DateFormatter()
    formatter.formatOptions = [.withInternetDateTime, .withFractionalSeconds]
    return formatter
  }

  static func value(after flag: String, in args: [String]) -> String? {
    guard let index = args.firstIndex(of: flag), args.indices.contains(index + 1) else {
      return nil
    }
    return args[index + 1]
  }

  static func hex(from calendar: EKCalendar) -> String {
    guard let color = calendar.cgColor, let converted = color.converted(
      to: CGColorSpaceCreateDeviceRGB(),
      intent: .defaultIntent,
      options: nil
    ), let components = converted.components, components.count >= 3 else {
      return "#3b82f6"
    }
    let r = Int((components[0] * 255).rounded())
    let g = Int((components[1] * 255).rounded())
    let b = Int((components[2] * 255).rounded())
    return String(format: "#%02x%02x%02x", r, g, b)
  }

  static func readWrite() -> EventWrite? {
    let args = Array(CommandLine.arguments.dropFirst())
    let data: Data
    if let path = value(after: "--in", in: args), let file = try? Data(contentsOf: URL(fileURLWithPath: path)) {
      data = file
    } else {
      data = FileHandle.standardInput.readDataToEndOfFile()
    }
    return try? JSONDecoder().decode(EventWrite.self, from: data)
  }

  static func write<T: Encodable>(_ payload: T) {
    let encoder = JSONEncoder()
    encoder.outputFormatting = [.sortedKeys]
    do {
      let data = try encoder.encode(payload)
      if let out = value(after: "--out", in: Array(CommandLine.arguments.dropFirst())) {
        try data.write(to: URL(fileURLWithPath: out))
      } else {
        FileHandle.standardOutput.write(data)
        FileHandle.standardOutput.write(Data("\n".utf8))
      }
    } catch {
      fail(error.localizedDescription)
    }
  }

  static func fail(_ message: String) -> Never {
    FileHandle.standardError.write(Data("\(message)\n".utf8))
    exit(1)
  }
}

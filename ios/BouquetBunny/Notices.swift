import UIKit
import UserNotifications
import WebKit

/// Plans the messages that come while the app is closed. The game decides what they say and when (src/notices.js)
/// and sends the whole plan each time it saves, so the newest plan always replaces the one before.
@MainActor
final class Notices: NSObject, WKScriptMessageHandler {
    static let name = "notices"

    private struct Notice {
        let date: Date, title: String, body: String

        init?(_ value: [String: Any]) {
            guard let at = value["at"] as? Double, let title = value["title"] as? String, let body = value["body"] as? String else { return nil }
            date = Date(timeIntervalSince1970: at / 1000)
            self.title = title
            self.body = body
        }
    }

    private let center = UNUserNotificationCenter.current()
    private var plan: [Notice] = []
    private var asking = false

    override init() {
        super.init()
        center.removeAllDeliveredNotifications()
        NotificationCenter.default.addObserver(self, selector: #selector(opened), name: UIApplication.didBecomeActiveNotification, object: nil)
    }

    @objc private func opened() { center.removeAllDeliveredNotifications() } // whoever is here sees it for themselves

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard let body = message.body as? [String: Any], let list = body["list"] as? [[String: Any]] else { return }
        plan = list.compactMap(Notice.init)
        let ask = body["ask"] as? Bool ?? false // true once something grows: before that there is no reason to ask
        Task { await update(ask: ask) }
    }

    private func update(ask: Bool) async {
        switch await center.notificationSettings().authorizationStatus {
        case .notDetermined:
            guard ask, !asking else { return }
            asking = true
            let allowed = (try? await center.requestAuthorization(options: [.alert, .sound])) ?? false
            asking = false
            if allowed { schedule() }
        case .denied: return
        default: schedule()
        }
    }

    private func schedule() {
        center.removeAllPendingNotificationRequests()
        for (index, notice) in plan.enumerated() where notice.date.timeIntervalSinceNow > 1 {
            let content = UNMutableNotificationContent()
            content.title = notice.title
            content.body = notice.body
            content.sound = .default
            let trigger = UNTimeIntervalNotificationTrigger(timeInterval: notice.date.timeIntervalSinceNow, repeats: false)
            center.add(UNNotificationRequest(identifier: "notice-\(index)", content: content, trigger: trigger))
        }
    }
}

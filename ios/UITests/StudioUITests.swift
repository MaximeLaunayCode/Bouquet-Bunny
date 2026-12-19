import XCTest

final class StudioUITests: XCTestCase {
    @MainActor
    func testArrangeUndoAndRelaunch() {
        let app = XCUIApplication()
        app.launch()
        let gallery = app.buttons["Gallery"]
        XCTAssertTrue(gallery.waitForExistence(timeout: 20))
        let starter = XCTAttachment(screenshot: app.screenshot())
        starter.name = "Starter bouquet"
        starter.lifetime = .keepAlways
        add(starter)
        gallery.tap()
        app.buttons["New bouquet"].tap()
        let count = app.staticTexts["stemCount"]
        XCTAssertTrue(count.wait(for: \.label, toEqual: "0 / 60", timeout: 5))
        app.buttons["add-daisy"].tap()
        XCTAssertTrue(count.wait(for: \.label, toEqual: "1 / 60", timeout: 5))
        app.buttons["Undo"].tap()
        XCTAssertTrue(count.wait(for: \.label, toEqual: "0 / 60", timeout: 5))
        app.buttons["Redo"].tap()
        XCTAssertTrue(count.wait(for: \.label, toEqual: "1 / 60", timeout: 5))
        app.terminate()
        app.launch()
        XCTAssertTrue(count.wait(for: \.label, toEqual: "1 / 60", timeout: 15))
        let screenshot = XCTAttachment(screenshot: app.screenshot())
        screenshot.lifetime = .keepAlways
        add(screenshot)
    }
}

import XCTest

final class StudioUITests: XCTestCase {
    @MainActor
    func testArrangeUndoAndRelaunch() {
        let app = XCUIApplication()
        app.launch()
        let gallery = app.buttons["Gallery"]
        XCTAssertTrue(gallery.waitForExistence(timeout: 20))
        let count = app.staticTexts["stemCount"]
        XCTAssertTrue(count.waitForExistence(timeout: 30))
        let starter = XCTAttachment(screenshot: app.screenshot())
        starter.name = "Starter bouquet"
        starter.lifetime = .keepAlways
        add(starter)
        app.buttons["Vases"].tap()
        app.buttons["add-celadon"].tap()
        XCTAssertTrue(count.waitForExistence(timeout: 20))
        app.buttons["Decor"].tap()
        app.buttons["add-sage"].tap()
        XCTAssertTrue(count.waitForExistence(timeout: 20))
        app.buttons["Greenery"].tap()
        XCTAssertTrue(app.buttons["add-fern"].waitForExistence(timeout: 10))
        let alternate = XCTAttachment(screenshot: app.screenshot())
        alternate.name = "Celadon and sage"
        alternate.lifetime = .keepAlways
        add(alternate)
        app.buttons["Collapse tray"].tap()
        app.buttons["Flowers"].tap()
        XCTAssertTrue(app.buttons["add-daisy"].waitForExistence(timeout: 10))
        gallery.tap()
        app.buttons["New bouquet"].tap()
        XCTAssertTrue(count.waitForExistence(timeout: 20))
        XCTAssertTrue(count.wait(for: \.label, toEqual: "0 / 60", timeout: 15))
        app.buttons["add-daisy"].tap()
        XCTAssertTrue(count.waitForExistence(timeout: 20))
        XCTAssertTrue(count.wait(for: \.label, toEqual: "1 / 60", timeout: 15))
        app.buttons["Undo"].tap()
        XCTAssertTrue(count.waitForExistence(timeout: 20))
        XCTAssertTrue(count.wait(for: \.label, toEqual: "0 / 60", timeout: 15))
        app.buttons["Redo"].tap()
        XCTAssertTrue(count.waitForExistence(timeout: 20))
        XCTAssertTrue(count.wait(for: \.label, toEqual: "1 / 60", timeout: 15))
        app.terminate()
        app.launch()
        XCTAssertTrue(count.waitForExistence(timeout: 20))
        XCTAssertTrue(count.wait(for: \.label, toEqual: "1 / 60", timeout: 15))
        let screenshot = XCTAttachment(screenshot: app.screenshot())
        screenshot.lifetime = .keepAlways
        add(screenshot)

        func point(_ x: CGFloat, _ y: CGFloat) -> XCUICoordinate {
            app.coordinate(withNormalizedOffset: CGVector(dx: x, dy: y))
        }
        func capture(_ name: String) {
            let frame = XCTAttachment(screenshot: app.screenshot())
            frame.name = name
            frame.lifetime = .keepAlways
            add(frame)
        }
        point(0.5, 0.32).press(forDuration: 0.2, thenDragTo: point(0.76, 0.27))
        XCTAssertTrue(app.buttons["Done editing"].waitForExistence(timeout: 10))
        capture("Bent stalk")
        for total in 2...3 {
            app.buttons["add-daisy"].tap()
            XCTAssertTrue(count.waitForExistence(timeout: 20))
            XCTAssertTrue(count.wait(for: \.label, toEqual: "\(total) / 60", timeout: 15))
        }
        app.buttons["Done editing"].tap()
        capture("Three daisies")
        point(0.5, 0.62).press(forDuration: 0.2, thenDragTo: point(0.65, 0.62))
        capture("Rotated daisies")
    }
}

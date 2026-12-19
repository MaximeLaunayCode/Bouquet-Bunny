// swift-tools-version: 6.0
import PackageDescription

let package = Package(
    name: "BloomCore",
    platforms: [.iOS(.v18), .macOS(.v15)],
    products: [.library(name: "BloomCore", targets: ["BloomCore"])],
    targets: [
        .target(name: "BloomCore"),
        .testTarget(name: "BloomCoreTests", dependencies: ["BloomCore"])
    ]
)

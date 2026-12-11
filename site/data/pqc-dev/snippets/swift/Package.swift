// swift-tools-version:6.2
// The Swift examples for research.cafesecurity.com/pqc/developers/code/.
// On Linux, swift-crypto runs its own implementation; on Apple platforms it uses CryptoKit.
import PackageDescription

let package = Package(
    name: "pqc-dev-snippets",
    platforms: [.macOS(.v26), .iOS(.v26)],
    dependencies: [
        .package(url: "https://github.com/apple/swift-crypto.git", exact: "5.2.0")
    ],
    targets: [
        .executableTarget(name: "MlKem", dependencies: [.product(name: "Crypto", package: "swift-crypto")]),
        .executableTarget(name: "MlDsa", dependencies: [.product(name: "Crypto", package: "swift-crypto")]),
        .executableTarget(name: "Hpke", dependencies: [.product(name: "Crypto", package: "swift-crypto")]),
        .executableTarget(name: "Interop", dependencies: [.product(name: "Crypto", package: "swift-crypto")]),
    ]
)

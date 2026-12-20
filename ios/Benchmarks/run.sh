#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
bin=$(mktemp -d)
trap 'rm -f "$bin/bench"; rmdir "$bin"' EXIT
swiftc -swift-version 6 -O -whole-module-optimization BloomCore/Sources/BloomCore/*.swift Benchmarks/Studio.swift -o "$bin/bench"
"$bin/bench"

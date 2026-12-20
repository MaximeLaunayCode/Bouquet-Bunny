#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
bin=$(mktemp -d)
trap 'rm -f "$bin/bench"; rmdir "$bin"' EXIT
if [ "$#" -eq 2 ]; then
    swiftc -swift-version 6 -O -whole-module-optimization -D BASELINE "$1"/*.swift Benchmarks/Studio.swift -o "$bin/bench"
    "$bin/bench" "$2"
else
    swiftc -swift-version 6 -O -whole-module-optimization BloomCore/Sources/BloomCore/*.swift Benchmarks/Studio.swift -o "$bin/bench"
    "$bin/bench" App/Resources/Botany.bin
fi

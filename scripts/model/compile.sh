#!/bin/sh
set -eu
# Zig 0.14.1 is only a build-time convenience for its freestanding Clang.
"${ZIG:-zig}" cc -target wasm32-freestanding -O3 -msimd128 -ffast-math -nostdlib \
  -Wl,--no-entry -Wl,--export-dynamic -Wl,--strip-all -Wl,-z,stack-size=262144 \
  scripts/model/bass.c -o public/models/kernel.wasm

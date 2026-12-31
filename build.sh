#!/bin/sh
# Compiles the Blood engine and packs it into docs/animablood.js and docs/index.html.
# Needs: brew install llvm lld
set -eu
cd "$(dirname "$0")"
export PATH="$HOME/.blood/bin:$PATH"
export BLOOD_CC="${BLOOD_CC:-/opt/homebrew/opt/llvm/bin/clang}"
export BLOOD_WASM_LD="${BLOOD_WASM_LD:-/opt/homebrew/opt/lld/bin/wasm-ld}"
mkdir -p docs out
[ "${1:-}" = page ] || blood build animablood --target wasm32-unknown-unknown --emit cdylib -o out/animablood.wasm
python3 pack.py

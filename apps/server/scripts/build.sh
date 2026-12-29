#!/bin/sh
set -eu
cd "$(dirname "$0")/.."
root=$(CDPATH='' cd -- ../.. && pwd)
. ./scripts/pinned-rust.sh
use_pinned_rust
cargo run --quiet --locked --manifest-path "$root/apps/server/Cargo.toml" --example worker_tool -- build

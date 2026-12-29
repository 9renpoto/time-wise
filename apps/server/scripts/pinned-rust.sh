channel=$(sed -n 's/^channel = "\([^"]*\)"/\1/p' "$root/rust-toolchain.toml")
[ -n "$channel" ] || { echo 'Missing pinned Rust channel' >&2; exit 1; }

use_pinned_rust() {
    RUSTC=$(rustup which --toolchain "$channel" rustc)
    RUSTDOC=$(rustup which --toolchain "$channel" rustdoc)
    PATH="$(dirname "$RUSTC"):$PATH"
    export RUSTC RUSTDOC PATH
}

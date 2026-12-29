# ADR 0012: Apple Silicon distribution for macOS

- Status: Accepted
- Date: 2026-12-29
- Related: #328, #237, #145

## Context

The original release workflow builds two macOS architectures. The first
Homebrew distribution targets Apple Silicon so we can verify installation and
first launch on the hardware we intend to support.

## Decision

Ship one aarch64 DMG per release and restrict the cask to Apple Silicon.
Intel Macs receive no supported DMG or cask. Revisit Intel support when
evaluating Homebrew on Linux (Linuxbrew). Windows installers stay unchanged.

## Validation boundary

Defer Developer ID signing and notarization while paid enrollment is on hold.
Keep Gatekeeper at its defaults. Before declaring distribution ready, verify
the stable tap update and record installation and first launch separately
on a physical Apple Silicon Mac.

## References

- [Homebrew hardware requirements](https://docs.brew.sh/Cask-Cookbook#depends_on-arch)

<details>
<summary>日本語</summary>

## 背景と決定

従来は macOS 向けに 2 種類の DMG をビルドしていた。初回配布では実機での
導入と初回起動を検証する対象を Apple Silicon に絞り、aarch64 DMG を 1 個だけ
配布する。Cask も同じ制限を設ける。Intel Mac 向けの DMG と Cask は提供せず、
Linuxbrew の検討時に再評価する。Windows の配布に変更はない。

有料登録の保留中は Developer ID 署名と公証を見送る。公開可否を判断する前に、
安定版による tap 更新を確認し、Gatekeeper を既定のままにした Apple Silicon
実機でインストールと初回起動の結果を別々に記録する。

</details>

#!/bin/sh
# curl -fsSL https://raw.githubusercontent.com/Tsurai7/claude-wrapped/main/install.sh | sh
set -eu

REPO=Tsurai7/claude-wrapped
URL="${CLAUDE_WRAPPED_URL:-https://github.com/$REPO/releases/latest/download}"
DIR="$HOME/.local/bin"

case "$(uname -s)" in
  Darwin) os=darwin ;;
  Linux) os=linux ;;
  *) echo "Unsupported system: $(uname -s). On Windows, run install.ps1 in PowerShell (see the README)." >&2; exit 1 ;;
esac
case "$(uname -m)" in
  x86_64 | amd64) arch=x64 ;;
  arm64 | aarch64) arch=arm64 ;;
  *) echo "Unsupported processor: $(uname -m)." >&2; exit 1 ;;
esac
# a Rosetta shell on Apple Silicon reports x86_64
if [ "$os" = darwin ] && [ "$arch" = x64 ] && [ "$(sysctl -n sysctl.proc_translated 2>/dev/null)" = 1 ]; then arch=arm64; fi

name="claude-wrapped-$os-$arch"
tmp=$(mktemp -d)
trap 'rm -rf "$tmp"' EXIT

echo "Downloading $name..."
curl -fSL --progress-bar -o "$tmp/$name" "$URL/$name"
curl -fsSL -o "$tmp/SHA256SUMS" "$URL/SHA256SUMS"
expected=$(awk -v n="$name" '$2 == n { print $1 }' "$tmp/SHA256SUMS")
if command -v sha256sum >/dev/null 2>&1; then actual=$(sha256sum "$tmp/$name" | cut -d' ' -f1)
else actual=$(shasum -a 256 "$tmp/$name" | cut -d' ' -f1); fi
if [ -z "$expected" ] || [ "$expected" != "$actual" ]; then
  echo "The download doesn't match its SHA-256 sum; nothing was installed." >&2
  exit 1
fi

mkdir -p "$DIR"
chmod +x "$tmp/$name"
mv "$tmp/$name" "$DIR/claude-wrapped"
echo "Installed $DIR/claude-wrapped $("$DIR/claude-wrapped" --version)"

case ":$PATH:" in
  *":$DIR:"*) ;;
  *)
    case "$(basename "${SHELL:-}")" in
      zsh) rc="$HOME/.zshrc" ;;
      bash) if [ "$os" = darwin ]; then rc="$HOME/.bash_profile"; else rc="$HOME/.bashrc"; fi ;;
      *) rc="" ;;
    esac
    if [ -n "$rc" ]; then
      if ! grep -qs '\.local/bin' "$rc"; then
        # shellcheck disable=SC2016 # written literally, expanded when the shell starts
        printf '\n# claude-wrapped\nexport PATH="$HOME/.local/bin:$PATH"\n' >> "$rc"
        echo "Added ~/.local/bin to PATH in $rc."
      fi
      echo "Open a new terminal, or run it now as: $DIR/claude-wrapped"
    else
      echo "Add $DIR to your PATH, or run it as: $DIR/claude-wrapped"
    fi
    ;;
esac

echo
echo "  claude-wrapped          your Wrapped in the browser"
echo "  claude-wrapped phone    the same, plus a QR code for your phone on the same Wi-Fi"

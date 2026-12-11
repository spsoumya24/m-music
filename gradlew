#!/usr/bin/env sh
# Small Gradle bootstrap for this starter project (downloads Gradle 8.13 once).
set -eu
VERSION="8.13"
BASE="${GRADLE_USER_HOME:-$HOME/.gradle}/mplayer-bootstrap"
DIST="$BASE/gradle-$VERSION"
ARCHIVE="$BASE/gradle-$VERSION-bin.zip"

if [ ! -x "$DIST/bin/gradle" ]; then
  mkdir -p "$BASE"
  URL="https://services.gradle.org/distributions/gradle-$VERSION-bin.zip"
  if command -v curl >/dev/null 2>&1; then
    curl -fL "$URL" -o "$ARCHIVE"
  elif command -v wget >/dev/null 2>&1; then
    wget -O "$ARCHIVE" "$URL"
  else
    echo "Please install curl or wget to download Gradle $VERSION." >&2
    exit 1
  fi
  if command -v unzip >/dev/null 2>&1; then
    unzip -q -o "$ARCHIVE" -d "$BASE"
  else
    echo "Please install unzip to extract Gradle $VERSION." >&2
    exit 1
  fi
  rm -f "$ARCHIVE"
fi
exec "$DIST/bin/gradle" "$@"

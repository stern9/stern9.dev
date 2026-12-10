#!/bin/sh
# Regenerates public/Avram-Stern-Resume.pdf from public/resume.html via local
# headless Chrome and verifies the output stays on 2 pages. Run locally after
# editing public/resume.html (not run in CI, which has no Chrome installed).
set -eu

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
HTML="$ROOT/public/resume.html"
PDF="$ROOT/public/Avram-Stern-Resume.pdf"

CHROME="${CHROME_BIN:-}"
if [ -z "$CHROME" ]; then
  if [ -x "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome" ]; then
    CHROME="/Applications/Google Chrome.app/Contents/MacOS/Google Chrome"
  elif command -v google-chrome >/dev/null 2>&1; then
    CHROME="$(command -v google-chrome)"
  elif command -v chromium >/dev/null 2>&1; then
    CHROME="$(command -v chromium)"
  else
    echo "Error: Chrome/Chromium not found. Set CHROME_BIN to its path." >&2
    exit 1
  fi
fi

"$CHROME" \
  --headless=new \
  --disable-gpu \
  --no-pdf-header-footer \
  --print-to-pdf="$PDF" \
  "file://$HTML" 2>/dev/null

if command -v swift >/dev/null 2>&1; then
  PAGES="$(swift -e "import Foundation; import PDFKit; print(PDFDocument(url: URL(fileURLWithPath: \"$PDF\"))!.pageCount)")"
  echo "Generated $PDF ($PAGES pages)"
  if [ "$PAGES" != "2" ]; then
    echo "Warning: expected 2 pages, got $PAGES" >&2
    exit 1
  fi
else
  echo "Generated $PDF"
fi

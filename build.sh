#!/bin/sh
# Build malzeit: install the browser app's packages, build it into web/dist, and pack the
# release zip into release/. Needs Node.js 22.12 or later and Python 3.9 or later.
set -e
dir=$(cd "$(dirname "$0")" && pwd)
if ! command -v npm >/dev/null 2>&1; then
    echo "Building malzeit needs Node.js 22.12 or later, and npm was not found." >&2
    exit 1
fi
python=""
for py in python3 python; do
    if command -v "$py" >/dev/null 2>&1; then
        python=$py
        break
    fi
done
if [ -z "$python" ]; then
    echo "Building malzeit needs Python 3.9 or later, and neither python3 nor python was found." >&2
    exit 1
fi
cd "$dir/web"
npm ci
npm run build
"$python" "$dir/dev/package.py"

#!/bin/sh
# Start the malzeit server. All arguments go to the server; ./malzeit.sh --help lists them.
dir=$(cd "$(dirname "$0")" && pwd)
for py in python3 python; do
    if command -v "$py" >/dev/null 2>&1; then
        exec "$py" "$dir/server/run.py" "$@"
    fi
done
echo "malzeit needs Python 3.9 or later, and neither python3 nor python was found." >&2
exit 1

#!/usr/bin/env python3
"""Start the malzeit server: python3 server/run.py [--host HOST] [--port PORT] [--app-dir DIR]
[--empty-room-hours HOURS] [--max-rooms ROOMS] [--max-objects OBJECTS] [--max-patches PATCHES]
[--allow-host NAME].

The start scripts malzeit.sh and malzeit.cmd call this file. Running it by path puts this
folder on sys.path, so the malzeit_server package is found without installing anything.
"""

import sys

if sys.version_info < (3, 9):
    sys.exit("malzeit needs Python 3.9 or later; this is Python %d.%d." % sys.version_info[:2])

from malzeit_server.cli import main  # after the version check on purpose

if __name__ == "__main__":
    sys.exit(main())

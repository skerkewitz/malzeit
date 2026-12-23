"""Tests of the tool a coding agent joins a room with: python3 -m unittest discover -s agent/tests -t agent"""

import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
TOOL = ROOT / "agent" / "malzeit-room"

# The tool is a folder of scripts, not a package, and works without the rest of the repository.
sys.path.insert(0, str(TOOL))
sys.path.insert(0, str(ROOT / "server"))

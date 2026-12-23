"""Reads the cases of testdata/rooms/ as the server's tests do."""

import importlib.util

from tests import ROOT

_spec = importlib.util.spec_from_file_location("test_shared_cases", ROOT / "server" / "tests" / "test_shared_cases.py")
_module = importlib.util.module_from_spec(_spec)
_spec.loader.exec_module(_module)
expand = _module.expand

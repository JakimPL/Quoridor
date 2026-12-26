import runpy
import sys

import pytest


def test_module_runs_the_command_line(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setattr(sys, "argv", ["quoridor"])
    with pytest.raises(SystemExit) as exit_info:
        runpy.run_module("quoridor", run_name="__main__")
    assert exit_info.value.code == 0

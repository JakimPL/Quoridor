import pytest
import uvicorn
from fastapi import FastAPI

from quoridor import __version__
from quoridor.cli import main


def test_main_succeeds_without_arguments() -> None:
    assert main([]) == 0


def test_version_flag_prints_version(capsys: pytest.CaptureFixture[str]) -> None:
    with pytest.raises(SystemExit) as exit_info:
        main(["--version"])
    assert exit_info.value.code == 0
    assert __version__ in capsys.readouterr().out


def test_play_serves_the_page_locally(monkeypatch: pytest.MonkeyPatch) -> None:
    served: list[tuple[FastAPI, str, int]] = []
    monkeypatch.setattr(uvicorn, "run", lambda app, host, port: served.append((app, host, port)))
    assert main(["play", "--port", "9000"]) == 0
    ((app, host, port),) = served
    assert isinstance(app, FastAPI)
    assert (host, port) == ("127.0.0.1", 9000)

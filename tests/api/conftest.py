from __future__ import annotations

from collections.abc import Iterator
from pathlib import Path

import pytest
from fastapi.testclient import TestClient

from quoridor.api import create_app
from quoridor.api.schemas import GameRecord
from quoridor.game import GameConfiguration


@pytest.fixture(name="client")
def client_fixture(tmp_path: Path) -> Iterator[TestClient]:
    with TestClient(create_app(tmp_path / "page")) as client:
        yield client


@pytest.fixture(name="record")
def record_fixture() -> GameRecord:
    configuration = GameConfiguration(
        width=9, height=9, walls_per_player=10, wall_length=2, players=2, repetition_limit=3, move_limit=200
    )
    return GameRecord(configuration=configuration, start=None, moves=["e2", "e8", "d4h"])

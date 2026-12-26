from __future__ import annotations

from pathlib import Path
from typing import Final

import pytest
from pydantic import BaseModel

from quoridor.game import Game
from quoridor.game.notation import format_action, parse_action
from tests.referees.random_play import unlimited_configuration

RECORDING: Final = Path("tests/referees/data/sigma_positions.json")


class RecordedTurn(BaseModel):
    pawn_moves: str
    walls: str
    played: str


class RecordedGame(BaseModel):
    size: int
    walls_per_player: int
    turns: list[RecordedTurn]


class Recording(BaseModel):
    """Games made by `scripts/record_sigma_positions.py`."""

    source: str
    commit: str
    games: list[RecordedGame]


@pytest.fixture(name="recording")
def recording_fixture(pytestconfig: pytest.Config) -> Recording:
    return Recording.model_validate_json((pytestconfig.rootpath / RECORDING).read_text(encoding="utf-8"))


def test_engine_agrees_with_recorded_sigma_games(recording: Recording) -> None:
    assert recording.games
    for recorded in recording.games:
        game = Game(
            unlimited_configuration(
                width=recorded.size,
                height=recorded.size,
                walls_per_player=recorded.walls_per_player,
                wall_length=2,
                players=2,
            )
        )
        for turn in recorded.turns:
            expected = {*turn.pawn_moves.split(), *turn.walls.split()}
            assert set(map(format_action, game.legal_actions())) == expected, game.position
            game.play(parse_action(turn.played))

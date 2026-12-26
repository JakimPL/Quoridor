from __future__ import annotations

import pytest

from quoridor.game import GameConfiguration


@pytest.fixture(name="configuration")
def configuration_fixture() -> GameConfiguration:
    return GameConfiguration(
        width=9, height=9, walls_per_player=10, wall_length=2, players=2, repetition_limit=3, move_limit=200
    )


@pytest.fixture(name="four_player_configuration")
def four_player_configuration_fixture() -> GameConfiguration:
    return GameConfiguration(
        width=5, height=5, walls_per_player=3, wall_length=2, players=4, repetition_limit=3, move_limit=200
    )

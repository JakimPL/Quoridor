from __future__ import annotations

import pytest

from quoridor.game import GameConfiguration
from quoridor.model import NetworkSettings


@pytest.fixture(name="network_settings")
def network_settings_fixture() -> NetworkSettings:
    return NetworkSettings(channels=8, blocks=3, blocks_between_pooling=2, value_channels=4)


@pytest.fixture(
    name="configuration",
    params=[(9, 9, 2), (5, 5, 2), (6, 4, 2), (4, 7, 3), (5, 6, 1)],
    ids=lambda shape: f"{shape[0]}x{shape[1]}, length {shape[2]}",
)
def configuration_fixture(request: pytest.FixtureRequest) -> GameConfiguration:
    width, height, wall_length = request.param
    return GameConfiguration(
        width=width,
        height=height,
        walls_per_player=4,
        wall_length=wall_length,
        players=2,
        repetition_limit=3,
        move_limit=100,
    )

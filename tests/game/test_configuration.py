from __future__ import annotations

import pytest
from pydantic import ValidationError

from quoridor.game import STANDARD_CONFIGURATION, GameConfiguration


@pytest.mark.parametrize(
    ("changes", "message"),
    [
        ({"width": 1}, "at least 2 columns"),
        ({"height": 2}, "3 rows"),
        ({"width": 2, "players": 4}, "3 columns with four players"),
        ({"width": 12, "height": 12}, "at most 128 squares"),
        ({"width": 27, "height": 4}, "26 columns"),
        ({"wall_length": 0}, "wall length"),
        ({"wall_length": 10}, "wall length"),
        ({"players": 3}, "2 or 4"),
        ({"repetition_limit": 1}, "repetition limit"),
        ({"move_limit": 0}, "move limit"),
        ({"walls_per_player": -1}, "greater than or equal to 0"),
    ],
)
def test_impossible_settings_are_rejected(changes: dict[str, int], message: str) -> None:
    with pytest.raises(ValidationError, match=message):
        GameConfiguration.model_validate({**STANDARD_CONFIGURATION.model_dump(), **changes})


def test_configuration_survives_a_round_trip_through_json() -> None:
    assert GameConfiguration.model_validate_json(STANDARD_CONFIGURATION.model_dump_json()) == STANDARD_CONFIGURATION

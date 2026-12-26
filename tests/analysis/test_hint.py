from __future__ import annotations

import pytest

from quoridor.analysis import find_hint
from quoridor.game import Game, GameConfiguration, Square


@pytest.mark.parametrize(("width", "height", "squares"), [(3, 3, 9), (2, 5, 6), (5, 3, 9)])
def test_area_stays_on_small_boards(width: int, height: int, squares: int) -> None:
    configuration = GameConfiguration(
        width=width, height=height, walls_per_player=1, wall_length=2, players=2, repetition_limit=3, move_limit=200
    )
    area = find_hint(Game(configuration)).area
    assert len(set(area)) == squares
    assert all(isinstance(square, Square) and square.column < width and square.row < height for square in area)

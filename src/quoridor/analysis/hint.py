from __future__ import annotations

from typing import Final

from pydantic import BaseModel, ConfigDict

from quoridor.analysis.search import Search
from quoridor.game import Action, Game, GameConfiguration, PawnMove, Square

HINT_SIMULATIONS: Final = 30_000
AREA_SIDE: Final = 3


class Hint(BaseModel):
    """A suggested move with the area around it, so that it can be revealed step by step."""

    model_config = ConfigDict(frozen=True)

    action: Action
    area: tuple[Square, ...]


def find_hint(game: Game) -> Hint:
    search = Search.for_play(game)
    search.run(HINT_SIMULATIONS)
    action = search.best_action()
    center = action.target if isinstance(action, PawnMove) else action.anchor
    return Hint(action=action, area=_area_around(center, game.configuration))


def _area_around(center: Square, configuration: GameConfiguration) -> tuple[Square, ...]:
    columns = _range_around(center.column, configuration.width)
    rows = _range_around(center.row, configuration.height)
    return tuple(Square(column, row) for row in rows for column in columns)


def _range_around(center: int, side: int) -> range:
    length = min(AREA_SIDE, side)
    first = min(max(center - AREA_SIDE // 2, 0), side - length)
    return range(first, first + length)

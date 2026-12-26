from __future__ import annotations

from pydantic import BaseModel, ConfigDict

from quoridor.game.actions import Square


class Position(BaseModel):
    """Everything on the board at one moment: walls, pawns, supplies, and the player to move.

    Players are numbered from zero in turn order.
    """

    model_config = ConfigDict(frozen=True, extra="forbid")

    horizontal_walls: tuple[Square, ...]
    vertical_walls: tuple[Square, ...]
    pawns: tuple[Square, ...]
    walls_left: tuple[int, ...]
    side_to_move: int

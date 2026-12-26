from __future__ import annotations

from enum import StrEnum
from typing import NamedTuple

from quoridor.game.configuration import GameConfiguration


class Square(NamedTuple):
    """A square counted from the lower-left corner of the board, starting at zero."""

    column: int
    row: int


class Orientation(StrEnum):
    HORIZONTAL = "h"
    VERTICAL = "v"


class PawnMove(NamedTuple):
    """A pawn move given by its landing square. The pawn's own square stands for a passed turn."""

    target: Square


class WallPlacement(NamedTuple):
    """A wall given by the lower-left square it touches."""

    anchor: Square
    orientation: Orientation


Action = PawnMove | WallPlacement


class ActionCodec:
    """Translates between actions and the numbers the engine and the models use for them."""

    def __init__(self, configuration: GameConfiguration) -> None:
        self._width = configuration.width
        self._height = configuration.height
        squares = [self.square_at(index) for index in range(configuration.width * configuration.height)]
        self._actions: list[Action] = [PawnMove(square) for square in squares]
        for is_horizontal, anchor in configuration.create_variant().wall_slots():
            orientation = Orientation.HORIZONTAL if is_horizontal else Orientation.VERTICAL
            self._actions.append(WallPlacement(squares[anchor], orientation))
        self._indices = {action: index for index, action in enumerate(self._actions)}

    @property
    def action_count(self) -> int:
        return len(self._actions)

    def wall_placements(self) -> list[WallPlacement]:
        return [action for action in self._actions if isinstance(action, WallPlacement)]

    def square_at(self, index: int) -> Square:
        row, column = divmod(index, self._width)
        return Square(column, row)

    def square_index(self, square: Square) -> int:
        """Return the engine's number for a square.

        Raises:
            ValueError: If the square lies outside the board.
        """
        if not (0 <= square.column < self._width and 0 <= square.row < self._height):
            raise ValueError(f"the square must lie on the board: {square}")
        return square.row * self._width + square.column

    def decode(self, index: int) -> Action:
        return self._actions[index]

    def encode(self, action: Action) -> int:
        """Return the engine's number for an action.

        Raises:
            ValueError: If the action does not fit on the board.
        """
        if action not in self._indices:
            raise ValueError(f"the action must fit on the board: {action}")
        return self._indices[action]

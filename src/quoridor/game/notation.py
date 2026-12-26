from __future__ import annotations

import re
from collections.abc import Iterable, Sequence
from string import ascii_lowercase
from typing import Final

from quoridor.game.actions import Action, Orientation, PawnMove, Square, WallPlacement
from quoridor.game.position import Position

SQUARE_PATTERN: Final = re.compile(r"([a-z])([1-9][0-9]*)")
ACTION_PATTERN: Final = re.compile(r"([a-z][1-9][0-9]*)([hv]?)")
MOVE_NUMBER_PATTERN: Final = re.compile(r"[0-9]+\.+")
PART_SEPARATOR: Final = "/"


class NotationError(ValueError):
    """Raised when a text does not follow the notation described in the rules."""


def format_square(square: Square) -> str:
    return f"{ascii_lowercase[square.column]}{square.row + 1}"


def parse_square(text: str) -> Square:
    match = SQUARE_PATTERN.fullmatch(text)
    if match is None:
        raise NotationError(f"a square must be a letter and a number, such as e2: {text!r}")
    column, row = match.groups()
    return Square(ascii_lowercase.index(column), int(row) - 1)


def format_action(action: Action) -> str:
    match action:
        case PawnMove(target):
            return format_square(target)
        case WallPlacement(anchor, orientation):
            return f"{format_square(anchor)}{orientation}"


def parse_action(text: str) -> Action:
    match = ACTION_PATTERN.fullmatch(text)
    if match is None:
        raise NotationError(f"a move must be a square, such as e2, or a wall, such as e3h: {text!r}")
    square_text, orientation = match.groups()
    square = parse_square(square_text)
    return WallPlacement(square, Orientation(orientation)) if orientation else PawnMove(square)


def format_moves(actions: Sequence[Action], players: int) -> str:
    """Write a game as numbered rounds, such as `1. e2 e8 2. e3 e3h`."""
    rounds = (actions[start : start + players] for start in range(0, len(actions), players))
    return " ".join(f"{number}. {' '.join(map(format_action, moves))}" for number, moves in enumerate(rounds, 1))


def parse_moves(text: str) -> list[Action]:
    """Read a list of moves. Round numbers are optional and ignored."""
    return [parse_action(move) for move in MOVE_NUMBER_PATTERN.sub(" ", text).split()]


def format_position(position: Position) -> str:
    parts = [
        _format_squares(position.horizontal_walls, separator=""),
        _format_squares(position.vertical_walls, separator=""),
        _format_squares(position.pawns, separator=" "),
        " ".join(map(str, position.walls_left)),
        str(position.side_to_move + 1),
    ]
    return " ".join(f" {PART_SEPARATOR} ".join(parts).split())


def parse_position(text: str) -> Position:
    """Read a position written as horizontal walls, vertical walls, pawns, walls left, and player to move."""
    parts = [part.strip() for part in text.split(PART_SEPARATOR)]
    if len(parts) != len(Position.model_fields):
        raise NotationError(f"a position must have five parts separated by {PART_SEPARATOR!r}: {text!r}")
    horizontal_walls, vertical_walls, pawns, walls_left, side_to_move = parts
    return Position(
        horizontal_walls=_parse_squares(horizontal_walls),
        vertical_walls=_parse_squares(vertical_walls),
        pawns=_parse_squares(pawns),
        walls_left=tuple(_parse_number(count) for count in walls_left.split()),
        side_to_move=_parse_number(side_to_move) - 1,
    )


def _format_squares(squares: Iterable[Square], separator: str) -> str:
    return separator.join(map(format_square, squares))


def _parse_squares(text: str) -> tuple[Square, ...]:
    compact = "".join(text.split())
    squares = SQUARE_PATTERN.findall(compact)
    if "".join(column + row for column, row in squares) != compact:
        raise NotationError(f"walls and pawns must be listed as squares, such as e3d5: {text!r}")
    return tuple(parse_square(column + row) for column, row in squares)


def _parse_number(text: str) -> int:
    if not text.isdecimal():
        raise NotationError(f"walls left and the player to move must be whole numbers: {text!r}")
    return int(text)

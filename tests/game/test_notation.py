from __future__ import annotations

import pytest

from quoridor.game import Action, ActionCodec, GameConfiguration, Orientation, PawnMove, Position, Square, WallPlacement
from quoridor.game.notation import (
    NotationError,
    format_action,
    format_moves,
    format_position,
    parse_action,
    parse_moves,
    parse_position,
    parse_square,
)

GAME: list[Action] = [
    PawnMove(Square(4, 1)),
    PawnMove(Square(4, 7)),
    WallPlacement(Square(4, 2), Orientation.HORIZONTAL),
]


@pytest.mark.parametrize(
    ("text", "action"),
    [
        ("a1", PawnMove(Square(0, 0))),
        ("e10", PawnMove(Square(4, 9))),
        ("e3h", WallPlacement(Square(4, 2), Orientation.HORIZONTAL)),
        ("h8v", WallPlacement(Square(7, 7), Orientation.VERTICAL)),
    ],
)
def test_actions_are_read_and_written(text: str, action: Action) -> None:
    assert parse_action(text) == action
    assert format_action(action) == text


def test_every_action_survives_a_round_trip(configuration: GameConfiguration) -> None:
    codec = ActionCodec(configuration)
    for action in map(codec.decode, range(codec.action_count)):
        assert parse_action(format_action(action)) == action


@pytest.mark.parametrize("text", ["", "e", "3", "e0", "e3x", "E3", "e3hv", "ee3"])
def test_unreadable_actions_are_rejected(text: str) -> None:
    with pytest.raises(NotationError):
        parse_action(text)


def test_unreadable_squares_are_rejected() -> None:
    with pytest.raises(NotationError):
        parse_square("e3h")


def test_moves_are_written_in_numbered_rounds() -> None:
    assert format_moves(GAME, players=2) == "1. e2 e8 2. e3h"


@pytest.mark.parametrize("text", ["1. e2 e8 2. e3h", "e2 e8\ne3h", "1.e2 e8 2.e3h"])
def test_moves_are_read_with_or_without_numbers(text: str) -> None:
    assert parse_moves(text) == GAME


@pytest.mark.parametrize(
    "text", ["e3d5 / f6 / e2 e8 / 8 9 / 1", "/ / e1 e9 / 10 10 / 2", "/ a1 / c1 e3 c5 a3 / 3 3 3 2 / 4"]
)
def test_positions_survive_a_round_trip(text: str) -> None:
    assert format_position(parse_position(text)) == text


def test_position_parts_are_read_in_order() -> None:
    assert parse_position("e3d5 / f6 / e2 e8 / 8 9 / 1") == Position(
        horizontal_walls=(Square(4, 2), Square(3, 4)),
        vertical_walls=(Square(5, 5),),
        pawns=(Square(4, 1), Square(4, 7)),
        walls_left=(8, 9),
        side_to_move=0,
    )


@pytest.mark.parametrize("text", ["e2 e8", "e3x / / e2 e8 / 8 9 / 1", "/ / e2 e8 / 8 -9 / 1", "/ / e2 e8 / 8 9 / x"])
def test_unreadable_positions_are_rejected(text: str) -> None:
    with pytest.raises(NotationError):
        parse_position(text)

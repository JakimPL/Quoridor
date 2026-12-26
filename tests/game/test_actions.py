from __future__ import annotations

import pytest

from quoridor.game import ActionCodec, GameConfiguration, Orientation, PawnMove, Square, WallPlacement


@pytest.fixture(name="codec")
def codec_fixture(configuration: GameConfiguration) -> ActionCodec:
    return ActionCodec(configuration)


def test_every_number_stands_for_one_action(codec: ActionCodec) -> None:
    actions = [codec.decode(index) for index in range(codec.action_count)]
    assert [codec.encode(action) for action in actions] == list(range(codec.action_count))


def test_actions_cover_squares_and_wall_slots(codec: ActionCodec) -> None:
    assert codec.action_count == 9 * 9 + 2 * 8 * 8


@pytest.mark.parametrize(
    "action",
    [
        PawnMove(Square(9, 0)),
        WallPlacement(Square(8, 0), Orientation.HORIZONTAL),
        WallPlacement(Square(0, 8), Orientation.HORIZONTAL),
        WallPlacement(Square(8, 0), Orientation.VERTICAL),
        WallPlacement(Square(0, 8), Orientation.VERTICAL),
    ],
)
def test_actions_outside_the_board_are_rejected(codec: ActionCodec, action: PawnMove | WallPlacement) -> None:
    with pytest.raises(ValueError, match="must fit on the board"):
        codec.encode(action)


@pytest.mark.parametrize("square", [Square(-1, 0), Square(0, 9)])
def test_squares_outside_the_board_are_rejected(codec: ActionCodec, square: Square) -> None:
    with pytest.raises(ValueError, match="must lie on the board"):
        codec.square_index(square)

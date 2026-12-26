from __future__ import annotations

import random
from typing import Final

import pytest

from quoridor.game import Game, GameConfiguration, Orientation, OutcomeKind, Position, Square
from tests.referees.plain_rules import PlainGame
from tests.referees.random_play import choose_action, unlimited_configuration

MOVES_PER_GAME: Final = 80
CROWDED_POSITIONS: Final = 400

VARIANTS: Final = {
    "standard": unlimited_configuration(width=9, height=9, walls_per_player=10, wall_length=2, players=2),
    "small": unlimited_configuration(width=5, height=5, walls_per_player=6, wall_length=2, players=2),
    "wide": unlimited_configuration(width=8, height=4, walls_per_player=8, wall_length=2, players=2),
    "tall": unlimited_configuration(width=3, height=8, walls_per_player=8, wall_length=2, players=2),
    "single-square walls": unlimited_configuration(width=5, height=6, walls_per_player=14, wall_length=1, players=2),
    "long walls": unlimited_configuration(width=7, height=6, walls_per_player=8, wall_length=3, players=2),
    "four players": unlimited_configuration(width=5, height=5, walls_per_player=3, wall_length=2, players=4),
    "four players, few walls": unlimited_configuration(width=3, height=4, walls_per_player=1, wall_length=2, players=4),
}


@pytest.mark.parametrize("seed", range(6))
@pytest.mark.parametrize("configuration", VARIANTS.values(), ids=VARIANTS.keys())
def test_engine_agrees_with_the_plain_rules(configuration: GameConfiguration, seed: int) -> None:
    generator = random.Random(seed)
    game = Game(configuration)
    for _ in range(MOVES_PER_GAME):
        plain_game = PlainGame.from_position(configuration, game.position)
        assert game.outcome.winner == plain_game.winner()
        if game.outcome.kind != OutcomeKind.Ongoing:
            break
        actions = game.legal_actions()
        assert len(actions) == len(set(actions))
        assert set(actions) == plain_game.legal_actions(), game.position
        game.play(choose_action(generator, actions))


def random_crowded_position(generator: random.Random, configuration: GameConfiguration) -> Position:
    """Scatter walls that respect overlap and crossing, and put the pawns next to each other."""
    start = Square(generator.randrange(configuration.width), generator.randrange(configuration.height))
    nearby = [
        Square(start.column + column_step, start.row + row_step)
        for column_step in range(-1, 2)
        for row_step in range(-1, 2)
        if 0 <= start.column + column_step < configuration.width and 0 <= start.row + row_step < configuration.height
    ]
    board = PlainGame(
        configuration,
        pawns=generator.sample(nearby, configuration.players),
        walls_left=[generator.randint(0, configuration.walls_per_player) for _ in range(configuration.players)],
        side_to_move=generator.randrange(configuration.players),
    )
    walls: dict[Orientation, list[Square]] = {orientation: [] for orientation in Orientation}
    wall_supply = configuration.players * configuration.walls_per_player
    slots = list(board.wall_slots())
    for wall in generator.sample(slots, generator.randint(0, len(slots))):
        if board.fits(wall):
            board.put_wall(wall)
            walls[wall.orientation].append(wall.anchor)
        if sum(map(len, walls.values())) == wall_supply:
            break
    return Position(
        horizontal_walls=tuple(walls[Orientation.HORIZONTAL]),
        vertical_walls=tuple(walls[Orientation.VERTICAL]),
        pawns=tuple(board.pawns),
        walls_left=tuple(board.walls_left),
        side_to_move=board.side_to_move,
    )


@pytest.mark.parametrize("configuration", VARIANTS.values(), ids=VARIANTS.keys())
def test_engine_agrees_when_pawns_meet(configuration: GameConfiguration) -> None:
    generator = random.Random(0)
    rejected = jumps = 0
    for _ in range(CROWDED_POSITIONS):
        position = random_crowded_position(generator, configuration)
        plain_game = PlainGame.from_position(configuration, position)
        if not all(plain_game.has_route(player, plain_game.closed_sides) for player in range(configuration.players)):
            rejected += 1
            with pytest.raises(ValueError, match="has no route"):
                Game.from_position(configuration, position)
            continue
        game = Game.from_position(configuration, position)
        if game.outcome.kind != OutcomeKind.Ongoing:
            continue
        assert set(game.legal_actions()) == plain_game.legal_actions(), position
        start = position.pawns[position.side_to_move]
        jumps += any(
            abs(target.column - start.column) + abs(target.row - start.row) == 2 for target in plain_game.pawn_targets()
        )
    assert rejected > 0
    assert jumps > 0

from __future__ import annotations

import random
from typing import Final

import pyspiel
import pytest

from quoridor.game import Action, Game, OutcomeKind, PawnMove, Square, WallPlacement
from quoridor.game.notation import parse_action
from tests.referees.random_play import choose_action, unlimited_configuration

GAMES_PER_BOARD: Final = 40


def translate(name: str, size: int) -> Action:
    """Turn an OpenSpiel action name, whose rows count from the top, into an action."""
    match parse_action(name):
        case PawnMove(target):
            return PawnMove(Square(target.column, size - 1 - target.row))
        case WallPlacement(anchor, orientation):
            return WallPlacement(Square(anchor.column, size - 2 - anchor.row), orientation)


def list_actions(state: pyspiel.State, size: int) -> dict[Action, int]:
    return {translate(state.action_to_string(action), size): action for action in state.legal_actions()}


@pytest.mark.parametrize(("size", "walls_per_player"), [(3, 3), (4, 4), (5, 6), (6, 7), (7, 8), (9, 10)])
def test_two_player_games_agree(size: int, walls_per_player: int) -> None:
    configuration = unlimited_configuration(
        width=size, height=size, walls_per_player=walls_per_player, wall_length=2, players=2
    )
    open_spiel_game = pyspiel.load_game("quoridor", {"board_size": size, "wall_count": walls_per_player, "players": 2})
    for seed in range(GAMES_PER_BOARD):
        generator = random.Random(seed)
        game = Game(configuration)
        state = open_spiel_game.new_initial_state()
        while not state.is_terminal():
            actions = list_actions(state, size)
            assert set(game.legal_actions()) == set(actions), game.position
            action = choose_action(generator, actions)
            game.play(action)
            state.apply_action(actions[action])
        returns = state.returns()
        if game.outcome.kind == OutcomeKind.Won:
            assert returns[game.outcome.winner or 0] == 1
        else:
            assert returns == [0, 0]


def test_four_player_walls_agree() -> None:
    size, walls_per_player = 7, 4
    configuration = unlimited_configuration(
        width=size, height=size, walls_per_player=walls_per_player, wall_length=2, players=4
    )
    open_spiel_game = pyspiel.load_game("quoridor", {"board_size": size, "wall_count": walls_per_player, "players": 4})
    for seed in range(GAMES_PER_BOARD):
        generator = random.Random(seed)
        game = Game(configuration)
        state = open_spiel_game.new_initial_state()
        while not state.is_terminal():
            actions = list_actions(state, size)
            legal_actions = set(game.legal_actions())
            assert set(actions) <= legal_actions, game.position
            assert all(isinstance(action, PawnMove) for action in legal_actions - set(actions)), game.position
            action = choose_action(generator, actions)
            game.play(action)
            state.apply_action(actions[action])

from __future__ import annotations

from collections.abc import Sequence

import pytest
import torch

from quoridor.game import Action, Game, GameConfiguration, PawnMove
from quoridor.matches import HandWrittenPlayer, MatchResult, NetworkPlayer, Openings, play_match
from quoridor.model import NetworkEvaluator, NetworkSettings, PolicyValueNetwork


@pytest.fixture(name="configuration")
def configuration_fixture() -> GameConfiguration:
    return GameConfiguration(
        width=5, height=5, walls_per_player=3, wall_length=2, players=2, repetition_limit=3, move_limit=60
    )


@pytest.fixture(name="network_player")
def network_player_fixture(configuration: GameConfiguration) -> NetworkPlayer:
    settings = NetworkSettings(channels=8, blocks=1, blocks_between_pooling=1, value_channels=4)
    evaluator = NetworkEvaluator(PolicyValueNetwork(configuration, settings), torch.device("cpu"), False)
    return NetworkPlayer(evaluator, simulations=8, waiting_per_game=2)


class Loiterer:
    """Moves its pawn back and forth and never tries to win."""

    def choose_actions(self, games: Sequence[Game]) -> list[Action]:
        return [min(action for action in game.legal_actions() if isinstance(action, PawnMove)) for game in games]


def test_a_better_player_wins_from_both_sides(configuration: GameConfiguration) -> None:
    result = play_match(HandWrittenPlayer(50), Loiterer(), configuration, Openings(5, moves=2, seed=0))
    assert result == MatchResult(wins=10, draws=0, losses=0)
    result = play_match(Loiterer(), HandWrittenPlayer(50), configuration, Openings(5, moves=2, seed=0))
    assert result == MatchResult(wins=0, draws=0, losses=10)


def test_a_network_finishes_every_game(configuration: GameConfiguration, network_player: NetworkPlayer) -> None:
    result = play_match(network_player, HandWrittenPlayer(20), configuration, Openings(4, moves=2, seed=1))
    assert result.games == 8


def test_a_player_scores_half_against_itself(configuration: GameConfiguration) -> None:
    player = HandWrittenPlayer(30)
    assert play_match(player, player, configuration, Openings(6, moves=3, seed=2)).score == 0.5


@pytest.mark.parametrize(
    ("result", "score", "sign"),
    [(MatchResult(3, 2, 1), 4 / 6, 1), (MatchResult(1, 0, 1), 0.5, 0), (MatchResult(0, 1, 9), 0.05, -1)],
)
def test_ratings_follow_the_score(result: MatchResult, score: float, sign: int) -> None:
    assert result.score == pytest.approx(score)
    assert (result.elo_difference > 0) - (result.elo_difference < 0) == sign


def test_a_perfect_score_has_a_finite_rating() -> None:
    assert 0 < MatchResult(wins=10, draws=0, losses=0).elo_difference < 1000

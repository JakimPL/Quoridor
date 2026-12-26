from __future__ import annotations

from collections.abc import Sequence
from typing import Final, Protocol

from quoridor._engine import SearchPool
from quoridor.analysis import Search
from quoridor.game import Action, Game
from quoridor.model import NetworkEvaluator

PLAY_BREADTH: Final = 0.0


class Player(Protocol):
    """Chooses one action in each of several games at once."""

    def choose_actions(self, games: Sequence[Game]) -> list[Action]: ...


class HandWrittenPlayer:
    """Plays with the hand-written judgment, as a fixed opponent to measure progress against."""

    def __init__(self, simulations: int) -> None:
        self._simulations = simulations

    def choose_actions(self, games: Sequence[Game]) -> list[Action]:
        return [self._choose(game) for game in games]

    def _choose(self, game: Game) -> Action:
        search = Search.for_play(game)
        search.run(self._simulations)
        return search.best_action()


class NetworkPlayer:
    """Plays with a network and searches all its games together."""

    def __init__(self, evaluator: NetworkEvaluator, simulations: int, waiting_per_game: int) -> None:
        self._evaluator = evaluator
        self._simulations = simulations
        self._waiting_per_game = waiting_per_game

    def choose_actions(self, games: Sequence[Game]) -> list[Action]:
        configuration = games[0].configuration
        pool = SearchPool(configuration.create_variant(), [game.copy_engine() for game in games], breadth=PLAY_BREADTH)
        while not pool.is_finished(self._simulations):
            planes = pool.gather(self._simulations, self._waiting_per_game)
            pool.provide(*self._evaluator.evaluate(planes))
        return [
            game.codec.decode(pool.best_lines(number, count=1, longest=1)[0][0][0]) for number, game in enumerate(games)
        ]

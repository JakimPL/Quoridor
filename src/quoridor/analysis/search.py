from __future__ import annotations

from typing import Final

from quoridor.analysis.line import Line
from quoridor.game import Action, Game

ANALYSIS_BREADTH: Final = 0.25
PLAY_BREADTH: Final = 0.0
SUPPORTED_PLAYERS: Final = 2


class Search:
    """A search from one position that can be continued for as long as needed.

    Use `for_analysis` to compare many moves and `for_play` to find the single best one.
    """

    def __init__(self, game: Game, breadth: float) -> None:
        self._codec = game.codec
        self._engine = game.start_engine_search(breadth)

    @classmethod
    def for_analysis(cls, game: Game) -> Search:
        return cls(game, ANALYSIS_BREADTH)

    @classmethod
    def for_play(cls, game: Game) -> Search:
        return cls(game, PLAY_BREADTH)

    @property
    def simulations(self) -> int:
        return self._engine.simulations

    def run(self, simulations: int) -> None:
        """Think further. Other threads keep running in the meantime."""
        self._engine.run(simulations)

    def best_lines(self, count: int, longest: int) -> list[Line]:
        """List the best moves found so far, strongest first."""
        return [
            Line(
                actions=tuple(map(self._codec.decode, actions)),
                chance_to_win=chance_to_win,
                share_of_attention=share_of_attention,
            )
            for actions, chance_to_win, share_of_attention in self._engine.best_lines(count, longest)
        ]

    def best_action(self) -> Action:
        """Return the strongest move found so far.

        Raises:
            ValueError: If the search has yet to run.
        """
        lines = self.best_lines(count=1, longest=1)
        if not lines:
            raise ValueError("the search must run before it can choose a move")
        return lines[0].actions[0]

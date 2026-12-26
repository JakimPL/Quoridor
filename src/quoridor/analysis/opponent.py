from __future__ import annotations

import random
from enum import StrEnum
from typing import Final

from pydantic import BaseModel, ConfigDict

from quoridor.analysis.search import Search
from quoridor.game import Action, Game

CONSIDERED_MOVES: Final = 8


class Strength(StrEnum):
    EASY = "easy"
    MEDIUM = "medium"
    STRONG = "strong"


class StrengthSettings(BaseModel):
    """How long the computer thinks and how freely it picks among the moves it considered.

    A variety of zero always plays the best move. One picks moves in proportion to their share of
    attention.
    """

    model_config = ConfigDict(frozen=True)

    simulations: int
    variety: float


STRENGTH_SETTINGS: Final = {
    Strength.EASY: StrengthSettings(simulations=60, variety=1.0),
    Strength.MEDIUM: StrengthSettings(simulations=1_000, variety=0.4),
    Strength.STRONG: StrengthSettings(simulations=30_000, variety=0.0),
}


class Opponent:
    """The computer player."""

    def __init__(self, strength: Strength, generator: random.Random) -> None:
        self._settings = STRENGTH_SETTINGS[strength]
        self._generator = generator

    def choose_action(self, game: Game) -> Action:
        search = Search.for_play(game)
        search.run(self._settings.simulations)
        if self._settings.variety == 0:
            return search.best_action()
        return self._pick_freely(search)

    def _pick_freely(self, search: Search) -> Action:
        lines = search.best_lines(count=CONSIDERED_MOVES, longest=1)
        weights = [line.share_of_attention ** (1 / self._settings.variety) for line in lines]
        return self._generator.choices(lines, weights)[0].actions[0]

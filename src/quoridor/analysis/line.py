from __future__ import annotations

from pydantic import BaseModel, ConfigDict

from quoridor.game import Action


class Line(BaseModel):
    """A move the computer considers, with the play it expects to follow.

    The chance to win belongs to the player who makes the first move. The share of attention says
    how much of the search went into this move, which ranks moves more reliably than the chance.
    """

    model_config = ConfigDict(frozen=True)

    actions: tuple[Action, ...]
    chance_to_win: float
    share_of_attention: float

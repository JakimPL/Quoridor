from __future__ import annotations

from pathlib import Path
from typing import Self

from pydantic import BaseModel, ConfigDict

from quoridor._engine import SelfPlayRecord


class PlayedGames(BaseModel):
    """A summary of the games one iteration has played."""

    model_config = ConfigDict(frozen=True)

    games: int
    moves: int
    first_player_wins: int
    second_player_wins: int

    @classmethod
    def summarize(cls, records: list[SelfPlayRecord]) -> Self:
        return cls(
            games=sum(record.games for record in records),
            moves=sum(record.moves for record in records),
            first_player_wins=sum(record.wins[0] for record in records),
            second_player_wins=sum(record.wins[1] for record in records),
        )


class IterationMetrics(BaseModel):
    """What happened in one iteration, stored as one line of the metrics file."""

    model_config = ConfigDict(frozen=True)

    iteration: int
    played: PlayedGames
    new_turns: int
    window_turns: int
    steps: int
    policy_loss: float
    value_loss: float
    playing_seconds: float
    learning_seconds: float

    def append_to(self, path: Path) -> None:
        with path.open("a", encoding="utf-8") as metrics:
            metrics.write(self.model_dump_json() + "\n")

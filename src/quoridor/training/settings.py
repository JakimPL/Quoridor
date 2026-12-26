from __future__ import annotations

import tomllib
from pathlib import Path
from typing import Literal, Self

from pydantic import BaseModel, ConfigDict, Field

from quoridor.game import GameConfiguration
from quoridor.model import NetworkSettings


class Settings(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")

    @classmethod
    def load(cls, path: Path) -> Self:
        return cls.model_validate(tomllib.loads(path.read_text(encoding="utf-8")))


class SelfPlaySettings(Settings):
    """How the network plays against itself.

    Only turns with a full search are learned from. Quick searches finish games sooner, which gives
    more results to learn from for the same effort.
    """

    games_per_iteration: int = Field(ge=1)
    full_simulations: int = Field(ge=2)
    quick_simulations: int = Field(ge=2)
    full_search_share: float = Field(gt=0, le=1)
    varied_moves: int = Field(ge=0)
    noise_share: float = Field(ge=0, le=1)
    noise_concentration: float = Field(gt=0)


class LearningSettings(Settings):
    """How the network learns from recorded games.

    The search value share blends the opinion of the search into the result of the game. Averaged
    weights follow the learned ones slowly and play all games.
    """

    batch_size: int = Field(ge=2)
    uses_per_turn: float = Field(gt=0)
    window_iterations: int = Field(ge=1)
    learning_rate: float = Field(gt=0)
    weight_decay: float = Field(ge=0)
    value_weight: float = Field(gt=0)
    search_value_share: float = Field(ge=0, le=1)
    averaging_decay: float = Field(ge=0, lt=1)


class ExperimentSettings(Settings):
    """Everything that shapes what is learned, and nothing about the computer it runs on."""

    seed: int
    game: GameConfiguration
    network: NetworkSettings
    self_play: SelfPlaySettings
    learning: LearningSettings
    warm_start_games: int = Field(ge=1)


class HardwareSettings(Settings):
    """Everything that depends on the computer. Changing it keeps an experiment comparable."""

    device: Literal["cpu", "cuda"]
    uses_half_precision: bool
    threads: int = Field(ge=1)
    parallel_games: int = Field(ge=1)
    waiting_per_game: int = Field(ge=1)
    largest_data_gigabytes: float = Field(gt=0)

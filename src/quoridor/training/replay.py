from __future__ import annotations

from typing import Final, NamedTuple

import numpy as np
import torch
from torch import Tensor

from quoridor._engine import encode_positions
from quoridor.game import GameConfiguration
from quoridor.training.run_directory import RunDirectory
from quoridor.training.turns import Turns

BYTES_PER_GIGABYTE: Final = 10**9


class Batch(NamedTuple):
    planes: Tensor
    visit_shares: Tensor
    results: Tensor
    search_values: Tensor


class ReplayWindow:
    """The most recent games, from which batches are drawn at random.

    Half of the turns are mirrored left to right, which doubles what each game teaches.
    """

    def __init__(self, configuration: GameConfiguration, turns: Turns, generator: np.random.Generator) -> None:
        self._variant = configuration.create_variant()
        self._mirrored_actions = np.array(self._variant.mirrored_actions())
        self._turns = turns
        self._generator = generator

    @property
    def turn_count(self) -> int:
        return self._turns.turn_count

    def draw(self, size: int) -> Batch:
        rows = self._generator.integers(self._turns.turn_count, size=size)
        is_mirrored = self._generator.random(size) < 0.5
        visit_shares = self._turns.visit_shares[rows].astype(np.float32)
        visit_shares[is_mirrored] = visit_shares[is_mirrored][:, self._mirrored_actions]
        return Batch(
            planes=torch.from_numpy(encode_positions(self._variant, self._turns.positions[rows], is_mirrored)),
            visit_shares=torch.from_numpy(visit_shares),
            results=torch.from_numpy(self._turns.results[rows]),
            search_values=torch.from_numpy(self._turns.search_values[rows]),
        )


def load_window(directory: RunDirectory, window_iterations: int) -> Turns:
    return Turns.join([Turns.load(path) for path in directory.recorded_games()[-window_iterations:]])


def delete_old_games(directory: RunDirectory, window_iterations: int, largest_gigabytes: float) -> None:
    """Keep the games of the window, and fewer when they take more space than allowed.

    The newest games always stay.
    """
    kept = 0
    for age, path in enumerate(reversed(directory.recorded_games())):
        kept += path.stat().st_size
        if age > 0 and (age >= window_iterations or kept > largest_gigabytes * BYTES_PER_GIGABYTE):
            path.unlink()

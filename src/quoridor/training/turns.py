from __future__ import annotations

from collections.abc import Sequence
from pathlib import Path
from typing import NamedTuple, Self

import numpy as np
from numpy.typing import NDArray

from quoridor._engine import SelfPlayRecord


class Turns(NamedTuple):
    """Recorded turns to learn from, one per row.

    Visit shares and values are told from the side of the player to move.
    """

    positions: NDArray[np.uint8]
    visit_shares: NDArray[np.float16]
    results: NDArray[np.float32]
    search_values: NDArray[np.float32]

    @classmethod
    def from_record(cls, record: SelfPlayRecord) -> Self:
        return cls(record.positions, record.visit_shares.astype(np.float16), record.results, record.search_values)

    @classmethod
    def load(cls, path: Path) -> Self:
        with np.load(path) as arrays:
            return cls(*(arrays[name] for name in cls._fields))

    @classmethod
    def join(cls, parts: Sequence[Turns]) -> Self:
        return cls(*(np.concatenate(arrays) for arrays in zip(*parts, strict=True)))

    @property
    def turn_count(self) -> int:
        return len(self.results)

    def save(self, path: Path) -> None:
        """Write the turns so that an interruption never leaves a half-written file behind."""
        unfinished = path.with_suffix(".part.npz")
        np.savez_compressed(unfinished, allow_pickle=False, **self._asdict())
        unfinished.replace(path)

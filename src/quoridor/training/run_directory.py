from __future__ import annotations

from pathlib import Path


class RunDirectory:
    """The files of one training run. This is the only place that knows their names."""

    def __init__(self, root: Path) -> None:
        self.root = root
        self.experiment = root / "experiment.json"
        self.checkpoint = root / "checkpoint.pt"
        self.metrics = root / "metrics.jsonl"
        self._games = root / "games"
        self._models = root / "models"

    def create(self) -> None:
        self._games.mkdir(parents=True, exist_ok=True)
        self._models.mkdir(parents=True, exist_ok=True)

    def games_of(self, iteration: int) -> Path:
        return self._games / f"iteration_{iteration:05}.npz"

    def model_of(self, iteration: int) -> Path:
        return self._models / f"iteration_{iteration:05}.pt"

    def recorded_games(self) -> list[Path]:
        """List the game files, oldest first."""
        return sorted(self._games.glob("iteration_*.npz"))

from __future__ import annotations

from pathlib import Path

import pytest

from quoridor.game import GameConfiguration
from quoridor.model import NetworkSettings
from quoridor.training import ExperimentSettings, HardwareSettings, LearningSettings, RunDirectory, SelfPlaySettings


@pytest.fixture(name="experiment")
def experiment_fixture() -> ExperimentSettings:
    return ExperimentSettings(
        seed=3,
        warm_start_games=8,
        game=GameConfiguration(
            width=3, height=4, walls_per_player=2, wall_length=2, players=2, repetition_limit=3, move_limit=20
        ),
        network=NetworkSettings(channels=8, blocks=2, blocks_between_pooling=2, value_channels=4),
        self_play=SelfPlaySettings(
            games_per_iteration=6,
            full_simulations=12,
            quick_simulations=4,
            full_search_share=0.5,
            varied_moves=4,
            noise_share=0.25,
            noise_concentration=10.0,
        ),
        learning=LearningSettings(
            batch_size=16,
            uses_per_turn=2.0,
            window_iterations=2,
            learning_rate=0.01,
            weight_decay=0.0001,
            value_weight=1.0,
            search_value_share=0.25,
            averaging_decay=0.9,
        ),
    )


@pytest.fixture(name="hardware")
def hardware_fixture() -> HardwareSettings:
    return HardwareSettings(
        device="cpu",
        uses_half_precision=False,
        threads=1,
        parallel_games=4,
        waiting_per_game=2,
        largest_data_gigabytes=1.0,
    )


@pytest.fixture(name="directory")
def directory_fixture(tmp_path: Path) -> RunDirectory:
    return RunDirectory(tmp_path / "run")

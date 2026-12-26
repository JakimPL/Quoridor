from __future__ import annotations

import pytest
import torch

from quoridor.model import Model
from quoridor.training import (
    ExperimentMismatchError,
    ExperimentSettings,
    HardwareSettings,
    RunDirectory,
    TrainingRun,
)
from quoridor.training.metrics import IterationMetrics


def read_metrics(directory: RunDirectory) -> list[IterationMetrics]:
    lines = directory.metrics.read_text(encoding="utf-8").splitlines()
    return [IterationMetrics.model_validate_json(line) for line in lines]


class TestTrainingRun:
    def test_each_iteration_leaves_a_model_and_metrics(
        self, directory: RunDirectory, experiment: ExperimentSettings, hardware: HardwareSettings
    ) -> None:
        TrainingRun(directory, experiment, hardware).run(iterations=2)
        assert [metrics.iteration for metrics in read_metrics(directory)] == [0, 1]
        for iteration in range(2):
            description = Model.load(directory.model_of(iteration)).description
            assert description.iteration == iteration
            assert description.configuration == experiment.game

    def test_every_iteration_plays_enough_games(
        self, directory: RunDirectory, experiment: ExperimentSettings, hardware: HardwareSettings
    ) -> None:
        TrainingRun(directory, experiment, hardware).run(iterations=2)
        warm_start, first = read_metrics(directory)
        assert warm_start.played.games >= experiment.warm_start_games
        assert first.played.games >= experiment.self_play.games_per_iteration

    def test_a_stopped_run_continues_where_it_ended(
        self, directory: RunDirectory, experiment: ExperimentSettings, hardware: HardwareSettings
    ) -> None:
        TrainingRun(directory, experiment, hardware).run(iterations=1)
        continued = TrainingRun(directory, experiment, hardware)
        assert continued.next_iteration == 1
        continued.run(iterations=2)
        assert [metrics.iteration for metrics in read_metrics(directory)] == [0, 1]

    def test_a_finished_run_has_nothing_left_to_do(
        self, directory: RunDirectory, experiment: ExperimentSettings, hardware: HardwareSettings
    ) -> None:
        TrainingRun(directory, experiment, hardware).run(iterations=1)
        TrainingRun(directory, experiment, hardware).run(iterations=1)
        assert len(read_metrics(directory)) == 1

    def test_other_hardware_can_continue_a_run(
        self, directory: RunDirectory, experiment: ExperimentSettings, hardware: HardwareSettings
    ) -> None:
        TrainingRun(directory, experiment, hardware).run(iterations=1)
        other_hardware = hardware.model_copy(update={"parallel_games": 2, "waiting_per_game": 1})
        assert TrainingRun(directory, experiment, other_hardware).next_iteration == 1

    def test_a_directory_belongs_to_one_experiment(
        self, directory: RunDirectory, experiment: ExperimentSettings, hardware: HardwareSettings
    ) -> None:
        TrainingRun(directory, experiment, hardware)
        with pytest.raises(ExperimentMismatchError):
            TrainingRun(directory, experiment.model_copy(update={"seed": 4}), hardware)

    def test_only_games_of_the_window_are_kept(
        self, directory: RunDirectory, experiment: ExperimentSettings, hardware: HardwareSettings
    ) -> None:
        TrainingRun(directory, experiment, hardware).run(iterations=4)
        assert directory.recorded_games() == [directory.games_of(2), directory.games_of(3)]

    def test_learning_changes_the_model(
        self, directory: RunDirectory, experiment: ExperimentSettings, hardware: HardwareSettings
    ) -> None:
        TrainingRun(directory, experiment, hardware).run(iterations=2)
        before, after = (Model.load(directory.model_of(iteration)).network for iteration in range(2))
        assert any(not torch.equal(old, new) for old, new in zip(before.parameters(), after.parameters(), strict=True))

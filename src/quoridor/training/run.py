from __future__ import annotations

import logging
import math
from time import perf_counter
from typing import Final

import numpy as np
import torch

from quoridor._engine import SelfPlayRecord
from quoridor.model import Model, ModelDescription, NetworkEvaluator, PolicyValueNetwork, save_completely
from quoridor.training.learner import Learner
from quoridor.training.metrics import IterationMetrics, PlayedGames
from quoridor.training.replay import ReplayWindow, delete_old_games, load_window
from quoridor.training.run_directory import RunDirectory
from quoridor.training.self_play import NetworkSelfPlay, play_warm_start
from quoridor.training.settings import ExperimentSettings, HardwareSettings
from quoridor.training.turns import Turns

LOGGER: Final = logging.getLogger(__name__)


class ExperimentMismatchError(ValueError):
    """Raised when a run directory belongs to a different experiment."""


class TrainingRun:
    """One experiment that can stop at any moment and continue later, also on another computer.

    An iteration plays games, learns from the most recent ones, and saves a model. Iteration zero
    learns from games played with the hand-written judgment. Stopping loses at most the iteration
    in progress.
    """

    def __init__(self, directory: RunDirectory, experiment: ExperimentSettings, hardware: HardwareSettings) -> None:
        self._directory = directory
        self._experiment = experiment
        self._hardware = hardware
        self._device = torch.device(hardware.device)
        torch.manual_seed(experiment.seed)
        network = PolicyValueNetwork(experiment.game, experiment.network)
        self._learner = Learner(network, experiment.learning, self._device)
        self._next_iteration = 0
        directory.create()
        self._claim_directory()
        if directory.checkpoint.exists():
            self._restore()
        self._self_play = NetworkSelfPlay(experiment, hardware, seed=experiment.seed + self._next_iteration + 1)

    @property
    def next_iteration(self) -> int:
        return self._next_iteration

    def run(self, iterations: int) -> None:
        """Continue until the run has completed a number of iterations in total."""
        while self._next_iteration < iterations:
            metrics = self._run_iteration(self._next_iteration)
            LOGGER.info(describe(metrics))

    def _run_iteration(self, iteration: int) -> IterationMetrics:
        start = perf_counter()
        records = self._play(iteration)
        turns = Turns.join([Turns.from_record(record) for record in records])
        turns.save(self._directory.games_of(iteration))
        played = perf_counter()

        learning = self._experiment.learning
        generator = np.random.default_rng([self._experiment.seed, iteration])
        window = ReplayWindow(
            self._experiment.game, load_window(self._directory, learning.window_iterations), generator
        )
        steps = math.ceil(turns.turn_count * learning.uses_per_turn / learning.batch_size)
        losses = self._learner.learn(window, steps)

        metrics = IterationMetrics(
            iteration=iteration,
            played=PlayedGames.summarize(records),
            new_turns=turns.turn_count,
            window_turns=window.turn_count,
            steps=steps,
            policy_loss=losses.policy,
            value_loss=losses.value,
            playing_seconds=played - start,
            learning_seconds=perf_counter() - played,
        )
        self._finish_iteration(iteration, metrics)
        return metrics

    def _play(self, iteration: int) -> list[SelfPlayRecord]:
        if iteration == 0:
            return [play_warm_start(self._experiment, self._hardware)]
        evaluator = NetworkEvaluator(self._learner.averaged_network, self._device, self._hardware.uses_half_precision)
        return self._self_play.play(evaluator, self._experiment.self_play.games_per_iteration)

    def _finish_iteration(self, iteration: int, metrics: IterationMetrics) -> None:
        description = ModelDescription(
            configuration=self._experiment.game, network=self._experiment.network, iteration=iteration
        )
        Model(description, self._learner.averaged_network).save(self._directory.model_of(iteration))
        self._next_iteration = iteration + 1
        save_completely(
            {"next_iteration": self._next_iteration, "learner": self._learner.state()}, self._directory.checkpoint
        )
        metrics.append_to(self._directory.metrics)
        delete_old_games(
            self._directory, self._experiment.learning.window_iterations, self._hardware.largest_data_gigabytes
        )

    def _claim_directory(self) -> None:
        path = self._directory.experiment
        if not path.exists():
            path.write_text(self._experiment.model_dump_json(indent=2) + "\n", encoding="utf-8")
        elif ExperimentSettings.model_validate_json(path.read_text(encoding="utf-8")) != self._experiment:
            raise ExperimentMismatchError(f"the run directory belongs to a different experiment: {path}")

    def _restore(self) -> None:
        content = torch.load(self._directory.checkpoint, map_location=self._device, weights_only=True)
        self._learner.restore(content["learner"])
        self._next_iteration = content["next_iteration"]


def describe(metrics: IterationMetrics) -> str:
    played = metrics.played
    return (
        f"Iteration {metrics.iteration}: {played.games} games, {played.moves / played.games:.0f} moves each, "
        f"first player won {played.first_player_wins / played.games:.0%}, "
        f"second {played.second_player_wins / played.games:.0%}, "
        f"policy loss {metrics.policy_loss:.3f}, value loss {metrics.value_loss:.3f}, "
        f"{metrics.playing_seconds:.0f} s playing, {metrics.learning_seconds:.0f} s learning"
    )

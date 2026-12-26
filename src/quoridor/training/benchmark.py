from __future__ import annotations

from time import perf_counter
from typing import Final, NamedTuple

import torch

from quoridor.model import NetworkEvaluator, PolicyValueNetwork
from quoridor.training.self_play import create_self_play
from quoridor.training.settings import ExperimentSettings, HardwareSettings

PARALLEL_GAMES: Final = (64, 128, 256, 512, 1024)


class Speed(NamedTuple):
    parallel_games: int
    positions_per_second: float
    waiting_share: float


def measure_self_play(
    experiment: ExperimentSettings, hardware: HardwareSettings, parallel_games: int, seconds: float
) -> Speed:
    """Measure how many positions the network judges per second during self-play.

    The waiting share is the part of the time spent on the network. A high share means the network
    is the limit, a low share means the search is.
    """
    network = PolicyValueNetwork(experiment.game, experiment.network)
    evaluator = NetworkEvaluator(network, torch.device(hardware.device), hardware.uses_half_precision)
    self_play = create_self_play(experiment, hardware, parallel_games, seed=experiment.seed)
    positions = 0
    waiting = 0.0
    evaluator.evaluate(self_play.gather())
    start = perf_counter()
    while perf_counter() - start < seconds:
        planes = self_play.gather()
        asked = perf_counter()
        answers = evaluator.evaluate(planes)
        waiting += perf_counter() - asked
        self_play.provide(*answers)
        positions += len(planes)
    elapsed = perf_counter() - start
    return Speed(parallel_games, positions / elapsed, waiting / elapsed)

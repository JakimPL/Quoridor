from __future__ import annotations

import numpy as np
import pytest
import torch

from quoridor.model import PolicyValueNetwork
from quoridor.training import ExperimentSettings, HardwareSettings
from quoridor.training.learner import Learner
from quoridor.training.replay import ReplayWindow
from quoridor.training.self_play import play_warm_start
from quoridor.training.turns import Turns

CPU = torch.device("cpu")


@pytest.fixture(name="window")
def window_fixture(experiment: ExperimentSettings, hardware: HardwareSettings) -> ReplayWindow:
    turns = Turns.from_record(play_warm_start(experiment, hardware))
    return ReplayWindow(experiment.game, turns, np.random.default_rng(0))


@pytest.fixture(name="learner")
def learner_fixture(experiment: ExperimentSettings) -> Learner:
    torch.manual_seed(0)
    return Learner(PolicyValueNetwork(experiment.game, experiment.network), experiment.learning, CPU)


def test_losses_fall_with_practice(learner: Learner, window: ReplayWindow) -> None:
    first = learner.learn(window, steps=5)
    learner.learn(window, steps=60)
    last = learner.learn(window, steps=5)
    assert last.policy < first.policy
    assert last.value < first.value


def test_restored_learner_continues_identically(
    learner: Learner, window: ReplayWindow, experiment: ExperimentSettings
) -> None:
    learner.learn(window, steps=3)
    twin = Learner(PolicyValueNetwork(experiment.game, experiment.network), experiment.learning, CPU)
    twin.restore(learner.state())
    planes = window.draw(4).planes
    for network in (learner.averaged_network, twin.averaged_network):
        network.eval()
    expected, actual = learner.averaged_network(planes), twin.averaged_network(planes)
    torch.testing.assert_close(actual, expected)

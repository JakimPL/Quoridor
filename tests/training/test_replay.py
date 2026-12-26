from __future__ import annotations

import numpy as np
import pytest

from quoridor._engine import PLANE_COUNT
from quoridor.game import ActionCodec
from quoridor.training import ExperimentSettings, HardwareSettings, RunDirectory
from quoridor.training.replay import ReplayWindow, delete_old_games, load_window
from quoridor.training.self_play import play_warm_start
from quoridor.training.turns import Turns


@pytest.fixture(name="turns")
def turns_fixture(experiment: ExperimentSettings, hardware: HardwareSettings) -> Turns:
    return Turns.from_record(play_warm_start(experiment, hardware))


def test_batches_hold_complete_turns(experiment: ExperimentSettings, turns: Turns) -> None:
    batch = ReplayWindow(experiment.game, turns, np.random.default_rng(0)).draw(32)
    assert batch.planes.shape == (32, PLANE_COUNT, experiment.game.height, experiment.game.width)
    assert batch.visit_shares.shape == (32, ActionCodec(experiment.game).action_count)
    assert np.allclose(batch.visit_shares.sum(dim=1).numpy(), 1, atol=1e-2)
    assert set(batch.results.tolist()) <= {-1.0, 0.0, 1.0}


def test_mirroring_keeps_moves_next_to_the_pawn(experiment: ExperimentSettings, turns: Turns) -> None:
    squares = experiment.game.width * experiment.game.height
    batch = ReplayWindow(experiment.game, turns, np.random.default_rng(0)).draw(200)
    columns = np.arange(squares) % experiment.game.width
    pawn_columns = columns[batch.planes[:, 0].flatten(start_dim=1).argmax(dim=1).numpy()]
    for pawn_column, shares in zip(pawn_columns, batch.visit_shares[:, :squares].numpy(), strict=True):
        assert np.all(np.abs(columns[shares > 0] - pawn_column) <= 2)
        tried = columns[shares > 0]
        assert tried.size == 0 or np.abs(tried - pawn_column).min() <= 1


def test_turns_survive_saving(directory: RunDirectory, turns: Turns) -> None:
    directory.create()
    turns.save(directory.games_of(0))
    turns.save(directory.games_of(1))
    window = load_window(directory, window_iterations=2)
    assert window.turn_count == 2 * turns.turn_count
    np.testing.assert_array_equal(window.positions[: turns.turn_count], turns.positions)
    np.testing.assert_array_equal(window.visit_shares[turns.turn_count :], turns.visit_shares)


def test_disk_limit_removes_the_oldest_games_first(directory: RunDirectory, turns: Turns) -> None:
    directory.create()
    for iteration in range(3):
        turns.save(directory.games_of(iteration))
    size = directory.games_of(0).stat().st_size
    delete_old_games(directory, window_iterations=10, largest_gigabytes=2.5 * size / 10**9)
    assert directory.recorded_games() == [directory.games_of(1), directory.games_of(2)]


def test_disk_limit_keeps_the_newest_games(directory: RunDirectory, turns: Turns) -> None:
    directory.create()
    turns.save(directory.games_of(0))
    delete_old_games(directory, window_iterations=10, largest_gigabytes=1e-12)
    assert directory.recorded_games() == [directory.games_of(0)]

from __future__ import annotations

import logging
import tomllib
from pathlib import Path

import pytest

from quoridor.training import ExperimentSettings, HardwareSettings, RunDirectory, TrainingRun, cli
from quoridor.training.settings import Settings


@pytest.fixture(name="hardware_file")
def hardware_file_fixture(tmp_path: Path, monkeypatch: pytest.MonkeyPatch) -> Path:
    monkeypatch.setattr(cli, "limit_threads", lambda count: None)
    path = tmp_path / "hardware.toml"
    path.write_text(
        'device = "cpu"\nuses_half_precision = false\nthreads = 1\nparallel_games = 4\n'
        "waiting_per_game = 2\nlargest_data_gigabytes = 1.0\n",
        encoding="utf-8",
    )
    return path


@pytest.mark.parametrize(("kind", "settings"), [("experiments", ExperimentSettings), ("hardware", HardwareSettings)])
def test_shipped_settings_can_be_loaded(pytestconfig: pytest.Config, kind: str, settings: type[Settings]) -> None:
    paths = sorted((pytestconfig.rootpath / "configurations" / kind).glob("*.toml"))
    assert paths
    for path in paths:
        content = tomllib.loads(path.read_text(encoding="utf-8"))
        assert settings.load(path).model_dump() == content


def test_a_model_can_be_matched_against_the_hand_written_opponent(
    hardware_file: Path,
    directory: RunDirectory,
    experiment: ExperimentSettings,
    hardware: HardwareSettings,
    caplog: pytest.LogCaptureFixture,
) -> None:
    TrainingRun(directory, experiment, hardware).run(iterations=1)
    model = str(directory.model_of(0))
    arguments = ["--hardware", str(hardware_file), "match", model, cli.HAND_WRITTEN]
    with caplog.at_level(logging.INFO):
        assert cli.main([*arguments, "--simulations", "4", "--openings", "2", "--opening-moves", "1"]) == 0
        assert cli.main([*arguments[:-1], model, "--simulations", "4", "--openings", "2", "--opening-moves", "1"]) == 0
    assert caplog.text.count("Elo") == 2


def test_the_benchmark_reports_every_number_of_parallel_games(
    hardware_file: Path,
    tmp_path: Path,
    experiment: ExperimentSettings,
    monkeypatch: pytest.MonkeyPatch,
    caplog: pytest.LogCaptureFixture,
) -> None:
    monkeypatch.setattr(cli, "PARALLEL_GAMES", (1, 2))
    monkeypatch.setattr(ExperimentSettings, "load", lambda path: experiment)
    arguments = ["--hardware", str(hardware_file), "benchmark", "--experiment", str(tmp_path), "--seconds", "0.1"]
    with caplog.at_level(logging.INFO):
        assert cli.main(arguments) == 0
    assert caplog.text.count("positions per second") == 2

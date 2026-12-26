from __future__ import annotations

import argparse
import logging
from collections.abc import Sequence
from pathlib import Path
from typing import Final

import torch

from quoridor._engine import limit_threads
from quoridor.matches import HandWrittenPlayer, MatchResult, NetworkPlayer, Openings, Player, play_match
from quoridor.model import Model, NetworkEvaluator
from quoridor.training.benchmark import PARALLEL_GAMES, measure_self_play
from quoridor.training.run import TrainingRun
from quoridor.training.run_directory import RunDirectory
from quoridor.training.settings import ExperimentSettings, HardwareSettings

LOGGER: Final = logging.getLogger(__name__)
HAND_WRITTEN: Final = "hand-written"


def main(arguments: Sequence[str] | None = None) -> int:
    logging.basicConfig(level=logging.INFO, format="%(message)s")
    options = build_parser().parse_args(arguments)
    hardware = HardwareSettings.load(options.hardware)
    limit_threads(hardware.threads)
    torch.set_num_threads(hardware.threads)
    match options.command:
        case "run":
            _run(options, hardware)
        case "benchmark":
            _benchmark(options, hardware)
        case "match":
            _match(options, hardware)
    return 0


def build_parser() -> argparse.ArgumentParser:
    parser = argparse.ArgumentParser(prog="quoridor-train", description="Train and compare Quoridor models.")
    parser.add_argument("--hardware", type=Path, required=True, help="settings file for this computer")
    commands = parser.add_subparsers(dest="command", required=True)

    run = commands.add_parser("run", help="start a training run or continue it")
    run.add_argument("directory", type=Path, help="folder of the run")
    run.add_argument("--experiment", type=Path, required=True, help="settings file of the experiment")
    run.add_argument("--iterations", type=int, required=True, help="iterations to reach in total")

    benchmark = commands.add_parser("benchmark", help="measure the speed of this computer")
    benchmark.add_argument("--experiment", type=Path, required=True, help="settings file of the experiment")
    benchmark.add_argument("--seconds", type=float, default=10, help="time for each measurement")

    match = commands.add_parser("match", help="let two models play against each other")
    match.add_argument("first", type=Path, help="model file")
    match.add_argument("second", help=f"model file, or {HAND_WRITTEN!r} for the opponent without a network")
    match.add_argument("--simulations", type=int, default=200, help="search effort per move")
    match.add_argument("--openings", type=int, default=50, help="random openings, each played from both sides")
    match.add_argument("--opening-moves", type=int, default=4, help="random moves at the start of each game")
    match.add_argument("--seed", type=int, default=0)
    return parser


def _run(options: argparse.Namespace, hardware: HardwareSettings) -> None:
    experiment = ExperimentSettings.load(options.experiment)
    run = TrainingRun(RunDirectory(options.directory), experiment, hardware)
    LOGGER.info("Starting with iteration %d on %s", run.next_iteration, hardware.device)
    run.run(options.iterations)


def _benchmark(options: argparse.Namespace, hardware: HardwareSettings) -> None:
    experiment = ExperimentSettings.load(options.experiment)
    for parallel_games in PARALLEL_GAMES:
        speed = measure_self_play(experiment, hardware, parallel_games, options.seconds)
        LOGGER.info(
            "%5d games at once: %8.0f positions per second, %3.0f%% of the time on the network",
            speed.parallel_games,
            speed.positions_per_second,
            100 * speed.waiting_share,
        )


def _match(options: argparse.Namespace, hardware: HardwareSettings) -> None:
    model = Model.load(options.first)
    result = play_match(
        _network_player(model, options.simulations, hardware),
        _opponent(options.second, options.simulations, hardware),
        model.description.configuration,
        Openings(options.openings, options.opening_moves, options.seed),
    )
    LOGGER.info(describe_match(result))


def _opponent(name: str, simulations: int, hardware: HardwareSettings) -> Player:
    if name == HAND_WRITTEN:
        return HandWrittenPlayer(simulations)
    return _network_player(Model.load(Path(name)), simulations, hardware)


def _network_player(model: Model, simulations: int, hardware: HardwareSettings) -> NetworkPlayer:
    evaluator = NetworkEvaluator(model.network, torch.device(hardware.device), hardware.uses_half_precision)
    return NetworkPlayer(evaluator, simulations, hardware.waiting_per_game)


def describe_match(result: MatchResult) -> str:
    return (
        f"{result.wins} wins, {result.draws} draws, {result.losses} losses: "
        f"{result.score:.1%} ± {result.score_error:.1%}, {result.elo_difference:+.0f} Elo"
    )

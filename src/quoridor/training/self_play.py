from __future__ import annotations

from typing import Final

from tqdm import tqdm

from quoridor._engine import SelfPlay, SelfPlayRecord
from quoridor.model import NetworkEvaluator, PendingAnswers
from quoridor.training.settings import ExperimentSettings, HardwareSettings

GROUPS: Final = 2


def create_self_play(
    experiment: ExperimentSettings, hardware: HardwareSettings, parallel_games: int, seed: int
) -> SelfPlay:
    settings = experiment.self_play
    return SelfPlay(
        experiment.game.create_variant(),
        parallel_games=parallel_games,
        waiting_per_game=hardware.waiting_per_game,
        full_simulations=settings.full_simulations,
        quick_simulations=settings.quick_simulations,
        full_search_share=settings.full_search_share,
        varied_moves=settings.varied_moves,
        noise_share=settings.noise_share,
        noise_concentration=settings.noise_concentration,
        seed=seed,
    )


def play_warm_start(experiment: ExperimentSettings, hardware: HardwareSettings) -> SelfPlayRecord:
    """Play the first games with the hand-written judgment, so that learning starts from sensible play."""
    self_play = create_self_play(experiment, hardware, hardware.parallel_games, seed=experiment.seed)
    self_play.play_without_network(experiment.warm_start_games)
    return self_play.take_record()


class NetworkSelfPlay:
    """Plays games with a network and keeps unfinished games for the next iteration.

    The games are split into groups. While the graphics card answers for one group, the processor
    searches for the other.
    """

    def __init__(self, experiment: ExperimentSettings, hardware: HardwareSettings, seed: int) -> None:
        games_per_group = max(hardware.parallel_games // GROUPS, 1)
        self._groups = [
            create_self_play(experiment, hardware, games_per_group, seed=GROUPS * seed + number)
            for number in range(GROUPS)
        ]

    def play(self, evaluator: NetworkEvaluator, games: int) -> list[SelfPlayRecord]:
        """Play until enough games are finished and return them, one record per group."""
        with tqdm(total=games, desc="Playing", leave=False, disable=None) as progress:
            while (finished := self._finished_count()) < games:
                self._play_round(evaluator)
                progress.update(self._finished_count() - finished)
        return [group.take_record() for group in self._groups]

    def _finished_count(self) -> int:
        return sum(group.finished_count for group in self._groups)

    def _play_round(self, evaluator: NetworkEvaluator) -> None:
        pending: list[PendingAnswers] = [evaluator.start(group.gather()) for group in self._groups]
        for group, answers in zip(self._groups, pending, strict=True):
            group.provide(*answers.finish())

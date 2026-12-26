from __future__ import annotations

import math
import random
from typing import NamedTuple

from quoridor.game import Game, GameConfiguration
from quoridor.matches.players import Player


class MatchResult(NamedTuple):
    """The result of a match from the side of the first player."""

    wins: int
    draws: int
    losses: int

    @property
    def games(self) -> int:
        return self.wins + self.draws + self.losses

    @property
    def score(self) -> float:
        return (self.wins + self.draws / 2) / self.games

    @property
    def score_error(self) -> float:
        """Return one standard error of the score."""
        mean_square = (self.wins + self.draws / 4) / self.games
        return math.sqrt(max(mean_square - self.score**2, 0) / self.games)

    @property
    def elo_difference(self) -> float:
        """Convert the score into a rating difference, limited by half a point at either end."""
        margin = 0.5 / self.games
        score = min(max(self.score, margin), 1 - margin)
        return 400 * math.log10(score / (1 - score))


class Openings(NamedTuple):
    """The random starts of a match. The same seed gives the same starts."""

    amount: int
    moves: int
    seed: int


class Pairing(NamedTuple):
    game: Game
    first_players_seat: int


def play_match(first: Player, second: Player, configuration: GameConfiguration, openings: Openings) -> MatchResult:
    """Play every opening twice, with the players swapping sides."""
    generator = random.Random(openings.seed)
    pairings = [
        Pairing(game, seat)
        for _ in range(openings.amount)
        for opening in [_random_opening(configuration, openings.moves, generator)]
        for seat, game in enumerate((opening, opening.copy()))
    ]
    while ongoing := [pairing for pairing in pairings if not pairing.game.outcome.is_over]:
        _play_turn(first, [game for game, seat in ongoing if game.side_to_move == seat])
        _play_turn(second, [game for game, seat in ongoing if _is_turn_of_second(game, seat)])
    return _count_results(pairings)


def _is_turn_of_second(game: Game, first_players_seat: int) -> bool:
    return not game.outcome.is_over and game.side_to_move != first_players_seat


def _play_turn(player: Player, games: list[Game]) -> None:
    if games:
        for game, action in zip(games, player.choose_actions(games), strict=True):
            game.play(action)


def _random_opening(configuration: GameConfiguration, moves: int, generator: random.Random) -> Game:
    while True:
        game = Game(configuration)
        for _ in range(moves):
            if not game.outcome.is_over:
                game.play(generator.choice(game.legal_actions()))
        if not game.outcome.is_over:
            return game


def _count_results(pairings: list[Pairing]) -> MatchResult:
    winners = [(game.outcome.winner, seat) for game, seat in pairings]
    wins = sum(winner == seat for winner, seat in winners)
    draws = sum(winner is None for winner, _ in winners)
    return MatchResult(wins, draws, losses=len(winners) - wins - draws)

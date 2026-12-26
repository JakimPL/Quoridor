from __future__ import annotations

from quoridor.analysis import SUPPORTED_PLAYERS
from quoridor.api.schemas import GameRecord
from quoridor.game import Game
from quoridor.game.notation import parse_action, parse_position


class InvalidGameError(Exception):
    """Raised when a request describes a game that the server cannot use."""


def replay(record: GameRecord) -> Game:
    """Play a recorded game from its start.

    Raises:
        InvalidGameError: If the start, a move, or its notation breaks the rules.
    """
    try:
        game = _start(record)
        for move in record.moves:
            game.play(parse_action(move))
    except ValueError as error:
        raise InvalidGameError(str(error)) from error
    return game


def replay_for_search(record: GameRecord) -> Game:
    """Play a recorded game that the computer is asked to think about.

    Raises:
        InvalidGameError: If the game breaks the rules, is over, or has too many players.
    """
    game = replay(record)
    if game.outcome.is_over:
        raise InvalidGameError("the game must still be in progress")
    if game.configuration.players != SUPPORTED_PLAYERS:
        raise InvalidGameError(f"the computer plays games with {SUPPORTED_PLAYERS} players")
    return game


def _start(record: GameRecord) -> Game:
    if record.start is None:
        return Game(record.configuration)
    return Game.from_position(record.configuration, parse_position(record.start))

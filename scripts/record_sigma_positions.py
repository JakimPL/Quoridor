from __future__ import annotations

import argparse
import importlib.util
import json
import logging
import random
from collections.abc import Sequence
from pathlib import Path
from types import ModuleType
from typing import Final, Protocol, TypedDict

from quoridor.game import Action, Orientation, PawnMove, Square, WallPlacement
from quoridor.game.notation import format_action

LOGGER: Final = logging.getLogger(__name__)
SOURCE: Final = "https://github.com/bartolomeo3000/SigmaQuoridor (MIT License)"
SEED: Final = 0
WALL_PROBABILITY: Final = 0.6
WALLS_PER_PLAYER_BY_SIZE: Final = {5: 6, 7: 8, 9: 10}
GAMES_PER_BOARD: Final = 8
MOVES_PER_GAME: Final = 80


class SigmaState(Protocol):
    position_history: dict[object, int]


class RecordedTurn(TypedDict):
    pawn_moves: str
    walls: str
    played: str


class RecordedGame(TypedDict):
    size: int
    walls_per_player: int
    turns: list[RecordedTurn]


def load_sigma(checkout: Path) -> ModuleType:
    specification = importlib.util.spec_from_file_location("sigma_game", checkout / "game.py")
    if specification is None or specification.loader is None:
        raise FileNotFoundError(f"the checkout must contain game.py: {checkout}")
    sigma = importlib.util.module_from_spec(specification)
    specification.loader.exec_module(sigma)
    return sigma


def record_game(sigma: ModuleType, size: int, walls_per_player: int, generator: random.Random) -> RecordedGame:
    state = sigma.State(boardsize=size, walls_p1=walls_per_player, walls_p2=walls_per_player)
    turns: list[RecordedTurn] = []
    while state.winner() == 0 and len(turns) < MOVES_PER_GAME:
        forget_repetitions(state)
        actions: dict[Action, object] = {
            translate(sigma, state, sigma_action): sigma_action for sigma_action in state.get_legal_actions()
        }
        pawn_moves: list[Action] = [action for action in actions if isinstance(action, PawnMove)]
        walls: list[Action] = [action for action in actions if isinstance(action, WallPlacement)]
        played = generator.choice(walls if walls and generator.random() < WALL_PROBABILITY else pawn_moves)
        turns.append(
            RecordedTurn(
                pawn_moves=format_actions(pawn_moves), walls=format_actions(walls), played=format_action(played)
            )
        )
        state = state.next(actions[played])
    return RecordedGame(size=size, walls_per_player=walls_per_player, turns=turns)


def forget_repetitions(state: SigmaState) -> None:
    """Lift Sigma's ban on third repetitions, which these rules treat as a draw."""
    state.position_history = {}


def translate(sigma: ModuleType, state: object, sigma_action: object) -> Action:
    if isinstance(sigma_action, sigma.WallAction):
        return WallPlacement(Square(sigma_action.x, sigma_action.y), Orientation(sigma_action.orientation))
    return PawnMove(Square(*sigma.State._pawn_dest(state, sigma_action)))


def format_actions(actions: Sequence[Action]) -> str:
    return " ".join(sorted(map(format_action, actions)))


def main() -> None:
    parser = argparse.ArgumentParser(description="Record random games and their legal moves from SigmaQuoridor.")
    parser.add_argument("checkout", type=Path, help="folder that holds Sigma's game.py")
    parser.add_argument("commit", help="commit of the checkout, stored with the recording")
    parser.add_argument("output", type=Path, help="JSON file to write")
    arguments = parser.parse_args()
    logging.basicConfig(level=logging.INFO, format="%(message)s")

    sigma = load_sigma(arguments.checkout)
    generator = random.Random(SEED)
    games: list[RecordedGame] = []
    for size, walls_per_player in WALLS_PER_PLAYER_BY_SIZE.items():
        LOGGER.info("Recording %d games on %d x %d", GAMES_PER_BOARD, size, size)
        games.extend(record_game(sigma, size, walls_per_player, generator) for _ in range(GAMES_PER_BOARD))
    recording = {"source": SOURCE, "commit": arguments.commit, "games": games}
    arguments.output.write_text(json.dumps(recording, separators=(",", ":")) + "\n", encoding="utf-8")
    LOGGER.info("Saved %d games to %s", len(games), arguments.output)


if __name__ == "__main__":
    main()

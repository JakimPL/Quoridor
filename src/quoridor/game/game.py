from __future__ import annotations

from collections.abc import Iterable
from typing import NamedTuple, Self

from quoridor import _engine
from quoridor._engine import OutcomeKind, WallRule
from quoridor.game.actions import Action, ActionCodec, Square, WallPlacement
from quoridor.game.configuration import GameConfiguration
from quoridor.game.position import Position


class IllegalActionError(ValueError):
    """Raised when an action breaks the rules or the game is already over."""


class Outcome(NamedTuple):
    """The result of a game. The winner is set only when the game is won."""

    kind: OutcomeKind
    winner: int | None

    @property
    def is_over(self) -> bool:
        return self.kind != OutcomeKind.Ongoing


class WallCheck(NamedTuple):
    """The rule that decides whether a wall may be placed.

    The player is set only when the wall would close that player's last route.
    """

    rule: WallRule
    player: int | None

    @property
    def is_legal(self) -> bool:
        return self.rule == WallRule.Legal


class Game:
    """A game in progress, played by the rules in `docs/rules.md`.

    This is the entry point for code that works with single games, such as the API. Search and
    self-play run inside the engine.
    """

    def __init__(self, configuration: GameConfiguration) -> None:
        self._configuration = configuration
        self._codec = ActionCodec(configuration)
        self._engine = _engine.Game(configuration.create_variant())

    @classmethod
    def from_position(cls, configuration: GameConfiguration, position: Position) -> Self:
        """Start a game from any position.

        Raises:
            ValueError: If the position breaks a rule, such as a wall that closes the last route.
        """
        codec = ActionCodec(configuration)
        engine = _engine.Game.from_setup(
            configuration.create_variant(),
            horizontal_walls=[codec.square_index(square) for square in position.horizontal_walls],
            vertical_walls=[codec.square_index(square) for square in position.vertical_walls],
            pawns=[codec.square_index(square) for square in position.pawns],
            walls_left=list(position.walls_left),
            side_to_move=position.side_to_move,
        )
        return cls._around(configuration, engine)

    @classmethod
    def _around(cls, configuration: GameConfiguration, engine: _engine.Game) -> Self:
        game = cls(configuration)
        game._engine = engine
        return game

    @property
    def configuration(self) -> GameConfiguration:
        return self._configuration

    @property
    def codec(self) -> ActionCodec:
        return self._codec

    @property
    def side_to_move(self) -> int:
        return self._engine.side_to_move

    @property
    def moves_played(self) -> int:
        return self._engine.moves_played

    @property
    def outcome(self) -> Outcome:
        return Outcome(*self._engine.outcome())

    @property
    def position(self) -> Position:
        return Position(
            horizontal_walls=self._squares(self._engine.horizontal_walls),
            vertical_walls=self._squares(self._engine.vertical_walls),
            pawns=self._squares(self._engine.pawns),
            walls_left=tuple(self._engine.walls_left),
            side_to_move=self._engine.side_to_move,
        )

    def legal_actions(self) -> list[Action]:
        """List every legal action. The list is empty once the game is over."""
        return [self._codec.decode(index) for index in self._engine.legal_actions()]

    def check_wall(self, placement: WallPlacement) -> WallCheck:
        """Explain whether the player to move may place a wall, and which rule forbids it."""
        return WallCheck(*self._engine.wall_verdict(self._codec.encode(placement)))

    def play(self, action: Action) -> None:
        """Play one action for the player to move.

        Raises:
            IllegalActionError: If the action is illegal or the game is over.
        """
        index = self._codec.encode(action)
        if index not in self._engine.legal_actions():
            raise IllegalActionError(f"the action must be legal in the current position: {action}")
        self._engine.play(index)

    def undo(self) -> bool:
        """Take back the last move and tell whether there was one."""
        return self._engine.undo()

    def route_to_goal(self, player: int) -> tuple[Square, ...]:
        """List the squares of one shortest route, from the pawn to the goal line.

        Walls shape the route and pawns are ignored.
        """
        return self._squares(self._engine.shortest_path(player))

    def distance_to_goal(self, player: int) -> int:
        """Count the steps on the player's shortest route."""
        return len(self.route_to_goal(player)) - 1

    def copy(self) -> Self:
        """Return an independent game with the same past and present."""
        return self._around(self._configuration, self.copy_engine())

    def copy_engine(self) -> _engine.Game:
        return self._engine.copy()

    def start_engine_search(self, breadth: float) -> _engine.Search:
        """Start a search from the current position. Later moves leave the search unchanged."""
        return _engine.Search(self._engine, breadth=breadth)

    def _squares(self, indices: Iterable[int]) -> tuple[Square, ...]:
        return tuple(self._codec.square_at(index) for index in indices)

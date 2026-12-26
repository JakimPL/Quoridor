# pylint: disable=too-many-arguments
from typing import final

@final
class Variant:
    def __new__(
        cls,
        *,
        width: int,
        height: int,
        walls_per_player: int,
        wall_length: int,
        players: int,
        repetition_limit: int | None,
        move_limit: int | None,
    ) -> Variant: ...
    @property
    def action_count(self) -> int: ...
    def wall_slots(self) -> list[tuple[bool, int]]: ...

@final
class OutcomeKind:
    Ongoing: OutcomeKind
    Won: OutcomeKind
    DrawnByRepetition: OutcomeKind
    DrawnByMoveLimit: OutcomeKind

@final
class WallRule:
    Legal: WallRule
    NoWallsLeft: WallRule
    Overlaps: WallRule
    Crosses: WallRule
    ClosesRoute: WallRule

@final
class Game:
    def __new__(cls, variant: Variant) -> Game: ...
    @staticmethod
    def from_setup(
        variant: Variant,
        *,
        horizontal_walls: list[int],
        vertical_walls: list[int],
        pawns: list[int],
        walls_left: list[int],
        side_to_move: int,
    ) -> Game: ...
    @property
    def side_to_move(self) -> int: ...
    @property
    def moves_played(self) -> int: ...
    @property
    def occurrences(self) -> int: ...
    @property
    def pawns(self) -> list[int]: ...
    @property
    def walls_left(self) -> list[int]: ...
    @property
    def horizontal_walls(self) -> list[int]: ...
    @property
    def vertical_walls(self) -> list[int]: ...
    def outcome(self) -> tuple[OutcomeKind, int | None]: ...
    def legal_actions(self) -> list[int]: ...
    def wall_verdict(self, action: int) -> tuple[WallRule, int | None]: ...
    def play(self, action: int) -> None: ...
    def undo(self) -> bool: ...
    def copy(self) -> Game: ...
    def distances(self, player: int) -> list[int | None]: ...

@final
class Search:
    def __new__(cls, game: Game, *, breadth: float) -> Search: ...
    @property
    def simulations(self) -> int: ...
    def run(self, simulations: int) -> None: ...
    def best_lines(self, count: int, longest: int) -> list[tuple[list[int], float, float]]: ...

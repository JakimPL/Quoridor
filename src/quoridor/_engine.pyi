# pylint: disable=too-many-arguments
from typing import Final, final

import numpy as np
from numpy.typing import NDArray

PACKED_LENGTH: Final[int]
PLANE_COUNT: Final[int]

def limit_threads(count: int) -> None: ...
def encode_positions(
    variant: Variant, packed: NDArray[np.uint8], is_mirrored: NDArray[np.bool_]
) -> NDArray[np.float32]: ...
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
    def mirrored_actions(self) -> list[int]: ...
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
    def shortest_path(self, player: int) -> list[int]: ...

@final
class Search:
    def __new__(cls, game: Game, *, breadth: float) -> Search: ...
    @property
    def simulations(self) -> int: ...
    def run(self, simulations: int) -> None: ...
    def best_lines(self, count: int, longest: int) -> list[tuple[list[int], float, float]]: ...

@final
class SearchPool:
    def __new__(cls, variant: Variant, games: list[Game], *, breadth: float) -> SearchPool: ...
    def is_finished(self, simulations: int) -> bool: ...
    def gather(self, simulations: int, most_waiting_each: int) -> NDArray[np.float32]: ...
    def provide(self, logits: NDArray[np.float32], values: NDArray[np.float32]) -> None: ...
    def best_lines(self, search: int, count: int, longest: int) -> list[tuple[list[int], float, float]]: ...

@final
class SelfPlayRecord:
    positions: NDArray[np.uint8]
    visit_shares: NDArray[np.float32]
    results: NDArray[np.float32]
    search_values: NDArray[np.float32]
    games: int
    moves: int
    wins: tuple[int, int]

@final
class SelfPlay:
    def __new__(
        cls,
        variant: Variant,
        *,
        parallel_games: int,
        waiting_per_game: int,
        full_simulations: int,
        quick_simulations: int,
        full_search_share: float,
        varied_moves: int,
        noise_share: float,
        noise_concentration: float,
        seed: int,
    ) -> SelfPlay: ...
    @property
    def finished_count(self) -> int: ...
    def gather(self) -> NDArray[np.float32]: ...
    def provide(self, logits: NDArray[np.float32], values: NDArray[np.float32]) -> None: ...
    def play_without_network(self, games: int) -> None: ...
    def take_record(self) -> SelfPlayRecord: ...

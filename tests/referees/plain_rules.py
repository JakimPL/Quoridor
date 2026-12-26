from __future__ import annotations

from collections.abc import Iterator
from dataclasses import dataclass, field
from typing import Final, Self

from quoridor.game import Action, GameConfiguration, Orientation, PawnMove, Position, Square, WallPlacement

STEPS: Final = ((0, 1), (1, 0), (0, -1), (-1, 0))

Side = frozenset[Square]
Corner = tuple[int, int]


@dataclass
class PlainGame:
    """The rules written as directly as possible, to check the engine against.

    It shares no logic with the engine: walls are sets of closed sides, and every wall placement
    runs a full route search for every player.
    """

    configuration: GameConfiguration
    pawns: list[Square]
    walls_left: list[int]
    side_to_move: int = 0
    closed_sides: set[Side] = field(default_factory=set)
    inner_corners: dict[Orientation, set[Corner]] = field(
        default_factory=lambda: {orientation: set() for orientation in Orientation}
    )

    @classmethod
    def from_position(cls, configuration: GameConfiguration, position: Position) -> Self:
        game = cls(configuration, list(position.pawns), list(position.walls_left), position.side_to_move)
        for anchor in position.horizontal_walls:
            game.put_wall(WallPlacement(anchor, Orientation.HORIZONTAL))
        for anchor in position.vertical_walls:
            game.put_wall(WallPlacement(anchor, Orientation.VERTICAL))
        return game

    def legal_actions(self) -> set[Action]:
        actions: set[Action] = {PawnMove(square) for square in self.pawn_targets()}
        actions.update(wall for wall in self.wall_slots() if self.is_wall_legal(wall))
        return actions or {PawnMove(self.pawns[self.side_to_move])}

    def pawn_targets(self) -> Iterator[Square]:
        start = self.pawns[self.side_to_move]
        for column_step, row_step in STEPS:
            adjacent = Square(start.column + column_step, start.row + row_step)
            if not self.are_connected(start, adjacent):
                continue
            if adjacent not in self.pawns:
                yield adjacent
                continue
            behind = Square(adjacent.column + column_step, adjacent.row + row_step)
            if self.are_connected(adjacent, behind) and behind not in self.pawns:
                yield behind
                continue
            for sign in (-1, 1):
                beside = Square(adjacent.column + sign * row_step, adjacent.row + sign * column_step)
                if self.are_connected(adjacent, beside) and beside not in self.pawns:
                    yield beside

    def wall_slots(self) -> Iterator[WallPlacement]:
        for orientation in Orientation:
            for row in range(self.configuration.height):
                for column in range(self.configuration.width):
                    wall = WallPlacement(Square(column, row), orientation)
                    if all(self.is_on_board(square) for side in self.sides_of(wall) for square in side):
                        yield wall

    def is_wall_legal(self, wall: WallPlacement) -> bool:
        if self.walls_left[self.side_to_move] == 0 or not self.fits(wall):
            return False
        closed_sides = self.closed_sides | self.sides_of(wall)
        return all(self.has_route(player, closed_sides) for player in range(len(self.pawns)))

    def fits(self, wall: WallPlacement) -> bool:
        other = Orientation.VERTICAL if wall.orientation == Orientation.HORIZONTAL else Orientation.HORIZONTAL
        overlaps = bool(self.sides_of(wall) & self.closed_sides)
        crosses = bool(self.inner_corners_of(wall) & self.inner_corners[other])
        return not overlaps and not crosses

    def has_route(self, player: int, closed_sides: set[Side]) -> bool:
        pending = [self.pawns[player]]
        seen = set(pending)
        while pending:
            square = pending.pop()
            if self.is_goal(player, square):
                return True
            for column_step, row_step in STEPS:
                neighbor = Square(square.column + column_step, square.row + row_step)
                is_open = self.is_on_board(neighbor) and frozenset((square, neighbor)) not in closed_sides
                if is_open and neighbor not in seen:
                    seen.add(neighbor)
                    pending.append(neighbor)
        return False

    def is_goal(self, player: int, square: Square) -> bool:
        last_row, last_column = self.configuration.height - 1, self.configuration.width - 1
        goals = {
            2: [square.row == last_row, square.row == 0],
            4: [square.row == last_row, square.column == last_column, square.row == 0, square.column == 0],
        }
        return goals[self.configuration.players][player]

    def winner(self) -> int | None:
        winners = [player for player, square in enumerate(self.pawns) if self.is_goal(player, square)]
        return winners[0] if winners else None

    def are_connected(self, first: Square, second: Square) -> bool:
        return self.is_on_board(second) and frozenset((first, second)) not in self.closed_sides

    def is_on_board(self, square: Square) -> bool:
        return 0 <= square.column < self.configuration.width and 0 <= square.row < self.configuration.height

    def sides_of(self, wall: WallPlacement) -> set[Side]:
        (column, row), length = wall.anchor, self.configuration.wall_length
        if wall.orientation == Orientation.HORIZONTAL:
            return {frozenset((Square(column + step, row), Square(column + step, row + 1))) for step in range(length)}
        return {frozenset((Square(column, row + step), Square(column + 1, row + step))) for step in range(length)}

    def inner_corners_of(self, wall: WallPlacement) -> set[Corner]:
        (column, row), length = wall.anchor, self.configuration.wall_length
        if wall.orientation == Orientation.HORIZONTAL:
            return {(column + step, row) for step in range(length - 1)}
        return {(column, row + step) for step in range(length - 1)}

    def put_wall(self, wall: WallPlacement) -> None:
        self.closed_sides |= self.sides_of(wall)
        self.inner_corners[wall.orientation] |= self.inner_corners_of(wall)

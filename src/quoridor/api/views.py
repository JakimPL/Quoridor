from __future__ import annotations

from collections.abc import Iterator
from typing import Final

from quoridor.analysis import Hint, Line, Search
from quoridor.api.schemas import (
    AnalysisUpdate,
    GameView,
    HintView,
    LineView,
    OutcomeName,
    OutcomeView,
    PlayerView,
    RefusalReason,
    RefusedWall,
)
from quoridor.game import Game, Orientation, OutcomeKind, Position, WallPlacement, WallRule
from quoridor.game.notation import format_action, format_position, format_square

OUTCOME_NAMES: Final = {
    OutcomeKind.Ongoing: OutcomeName.ONGOING,
    OutcomeKind.Won: OutcomeName.WON,
    OutcomeKind.DrawnByRepetition: OutcomeName.DRAWN_BY_REPETITION,
    OutcomeKind.DrawnByMoveLimit: OutcomeName.DRAWN_BY_MOVE_LIMIT,
}

REFUSAL_REASONS: Final = {
    WallRule.NoWallsLeft: RefusalReason.NO_WALLS_LEFT,
    WallRule.Overlaps: RefusalReason.OVERLAPS,
    WallRule.Crosses: RefusalReason.CROSSES,
    WallRule.ClosesRoute: RefusalReason.CLOSES_ROUTE,
}


def view_game(game: Game) -> GameView:
    position = game.position
    return GameView(
        position=format_position(position),
        players=[_view_player(game, position, player) for player in range(game.configuration.players)],
        walls=[format_action(wall) for wall in _placed_walls(position)],
        side_to_move=position.side_to_move,
        outcome=OutcomeView(name=OUTCOME_NAMES[game.outcome.kind], winner=game.outcome.winner),
        legal_moves=[format_action(action) for action in game.legal_actions()],
        refused_walls=list(_refused_walls(game)),
    )


def view_hint(hint: Hint) -> HintView:
    return HintView(move=format_action(hint.action), area=[format_square(square) for square in hint.area])


def view_analysis(request: int, search: Search, side_to_move: int, lines: list[Line], is_final: bool) -> AnalysisUpdate:
    chance = lines[0].chance_to_win
    return AnalysisUpdate(
        request=request,
        simulations=search.simulations,
        chances=[chance, 1 - chance] if side_to_move == 0 else [1 - chance, chance],
        lines=[_view_line(line) for line in lines],
        is_final=is_final,
    )


def _view_player(game: Game, position: Position, player: int) -> PlayerView:
    route = game.route_to_goal(player)
    return PlayerView(
        pawn=format_square(position.pawns[player]),
        walls_left=position.walls_left[player],
        steps_to_goal=len(route) - 1,
        route=[format_square(square) for square in route],
    )


def _view_line(line: Line) -> LineView:
    return LineView(
        moves=[format_action(action) for action in line.actions],
        chance_to_win=line.chance_to_win,
        share_of_attention=line.share_of_attention,
    )


def _placed_walls(position: Position) -> Iterator[WallPlacement]:
    for anchor in position.horizontal_walls:
        yield WallPlacement(anchor, Orientation.HORIZONTAL)
    for anchor in position.vertical_walls:
        yield WallPlacement(anchor, Orientation.VERTICAL)


def _refused_walls(game: Game) -> Iterator[RefusedWall]:
    for wall in game.codec.wall_placements():
        check = game.check_wall(wall)
        if not check.is_legal:
            yield RefusedWall(wall=format_action(wall), reason=REFUSAL_REASONS[check.rule], player=check.player)

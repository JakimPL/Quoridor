from __future__ import annotations

import pytest

from quoridor.game import (
    Game,
    GameConfiguration,
    IllegalActionError,
    Outcome,
    OutcomeKind,
    PawnMove,
    WallCheck,
    WallPlacement,
    WallRule,
)
from quoridor.game.notation import format_position, format_square, parse_action, parse_moves, parse_position


def set_up(configuration: GameConfiguration, position: str) -> Game:
    return Game.from_position(configuration, parse_position(position))


def pawn_targets(game: Game) -> set[str]:
    return {format_square(action.target) for action in game.legal_actions() if isinstance(action, PawnMove)}


def check_wall(game: Game, name: str) -> WallCheck:
    placement = parse_action(name)
    assert isinstance(placement, WallPlacement)
    check = game.check_wall(placement)
    assert check.is_legal == (placement in game.legal_actions())
    return check


def play(game: Game, moves: str) -> None:
    for action in parse_moves(moves):
        game.play(action)


class TestPawnMoves:
    @pytest.mark.parametrize(
        ("position", "expected"),
        [
            pytest.param("/ / e1 e9 / 10 10 / 1", {"d1", "f1", "e2"}, id="steps from the edge"),
            pytest.param("e4 / d4 / e4 e9 / 9 9 / 1", {"f4", "e3"}, id="walls stop steps"),
            pytest.param("/ / e4 e5 / 10 10 / 1", {"d4", "f4", "e3", "e6"}, id="straight jump"),
            pytest.param("e4 / / e4 e5 / 9 10 / 1", {"d4", "f4", "e3"}, id="wall between the pawns"),
            pytest.param("e5 / / e4 e5 / 9 10 / 1", {"d4", "f4", "e3", "d5", "f5"}, id="wall behind the pawn"),
            pytest.param("e5 / d5 / e4 e5 / 9 9 / 1", {"d4", "f4", "e3", "f5"}, id="wall behind and to one side"),
            pytest.param("/ / e8 e9 / 10 10 / 1", {"d8", "f8", "e7", "d9", "f9"}, id="edge behind the pawn"),
            pytest.param("/ e4 / d4 e4 / 9 10 / 1", {"c4", "d3", "d5", "e3", "e5"}, id="jump to the right is closed"),
        ],
    )
    def test_two_players(self, configuration: GameConfiguration, position: str, expected: set[str]) -> None:
        assert pawn_targets(set_up(configuration, position)) == expected

    def test_side_jump_past_a_second_pawn(self, four_player_configuration: GameConfiguration) -> None:
        game = set_up(four_player_configuration, "/ / c2 c3 c4 e5 / 3 3 3 3 / 1")
        assert pawn_targets(game) == {"b2", "d2", "c1", "b3", "d3"}

    def test_player_without_any_move_passes(self, four_player_configuration: GameConfiguration) -> None:
        game = set_up(four_player_configuration, "a1 / / a1 b1 e5 c1 / 0 1 1 1 / 1")
        assert game.legal_actions() == [parse_action("a1")]
        game.play(parse_action("a1"))
        assert game.side_to_move == 1

    def test_passing_is_illegal_with_other_moves(self, configuration: GameConfiguration) -> None:
        with pytest.raises(IllegalActionError):
            Game(configuration).play(parse_action("e1"))


class TestWallPlacement:
    @pytest.mark.parametrize("name", ["c4h", "d4h", "e4h"])
    def test_walls_may_not_overlap(self, configuration: GameConfiguration, name: str) -> None:
        game = set_up(configuration, "d4 / / e1 e9 / 9 10 / 1")
        assert check_wall(game, name).rule == WallRule.Overlaps

    def test_walls_may_not_cross(self, configuration: GameConfiguration) -> None:
        game = set_up(configuration, "d4 / / e1 e9 / 9 10 / 1")
        assert check_wall(game, "d4v").rule == WallRule.Crosses

    @pytest.mark.parametrize("name", ["b4h", "f4h", "c4v", "e4v", "d5v", "d3v"])
    def test_walls_may_touch(self, configuration: GameConfiguration, name: str) -> None:
        game = set_up(configuration, "d4 / / e1 e9 / 9 10 / 1")
        assert check_wall(game, name).is_legal

    def test_wall_may_pass_between_two_walls_that_meet(self, configuration: GameConfiguration) -> None:
        game = set_up(configuration, "b4d4 / / e1 e9 / 9 9 / 1")
        assert check_wall(game, "c4v").is_legal

    def test_empty_supply_leaves_only_pawn_moves(self, configuration: GameConfiguration) -> None:
        game = set_up(configuration, "/ / e1 e9 / 0 10 / 1")
        assert check_wall(game, "a1h").rule == WallRule.NoWallsLeft
        assert all(isinstance(action, PawnMove) for action in game.legal_actions())


class TestRouteRule:
    """The wall `b8v` closes the corner area a9-b9 once `a8h` lies below it."""

    def test_closing_in_the_opponent_is_illegal(self, configuration: GameConfiguration) -> None:
        game = set_up(configuration, "a8 / / e1 a9 / 9 10 / 1")
        assert check_wall(game, "b8v") == WallCheck(WallRule.ClosesRoute, player=1)
        with pytest.raises(IllegalActionError):
            game.play(parse_action("b8v"))

    def test_closing_in_yourself_is_illegal(self, configuration: GameConfiguration) -> None:
        game = set_up(configuration, "a8 / / e1 a9 / 9 10 / 2")
        assert check_wall(game, "b8v") == WallCheck(WallRule.ClosesRoute, player=1)

    def test_closing_an_empty_area_is_legal(self, configuration: GameConfiguration) -> None:
        game = set_up(configuration, "a8 / / e1 e9 / 9 10 / 1")
        assert check_wall(game, "b8v").is_legal

    def test_closing_the_whole_goal_line_is_illegal(self, configuration: GameConfiguration) -> None:
        game = set_up(configuration, "a8c8e8h6 / h7 / e1 d5 / 8 7 / 2")
        assert check_wall(game, "g8h") == WallCheck(WallRule.ClosesRoute, player=0)

    def test_closing_part_of_the_goal_line_is_legal(self, configuration: GameConfiguration) -> None:
        game = set_up(configuration, "a8c8e8 / h7 / e1 d5 / 8 8 / 2")
        assert check_wall(game, "g8h").is_legal

    def test_pawn_in_a_corridor_keeps_the_route_open(self, configuration: GameConfiguration) -> None:
        game = set_up(configuration, "a5a4 / / b5 a5 / 9 9 / 2")
        assert pawn_targets(game) == {"c5"}
        assert game.distance_to_goal(1) == 6

    def test_closing_the_corridor_on_both_pawns_is_illegal(self, configuration: GameConfiguration) -> None:
        game = set_up(configuration, "a5a4 / / b5 a5 / 9 9 / 2")
        assert check_wall(game, "b5v") == WallCheck(WallRule.ClosesRoute, player=0)


class TestSetup:
    @pytest.mark.parametrize(
        ("position", "message"),
        [
            ("a8 / b8 / e1 a9 / 9 9 / 1", "player 2 has no route"),
            ("d4e4 / / e1 e9 / 9 9 / 1", "overlap"),
            ("d4 / d4 / e1 e9 / 9 9 / 1", "cross"),
            ("i4 / / e1 e9 / 9 9 / 1", "every wall must lie inside"),
            ("/ / e1 e1 / 10 10 / 1", "its own square"),
            ("/ / e1 / 10 10 / 1", "one pawn and one wall supply per player"),
            ("/ / e1 e9 / 11 10 / 1", "more walls than the rules allow"),
            ("/ / e1 e9 / 10 10 / 3", "player to move"),
            ("/ / e1 j9 / 10 10 / 1", "must lie on the board"),
        ],
    )
    def test_impossible_positions_are_rejected(
        self, configuration: GameConfiguration, position: str, message: str
    ) -> None:
        with pytest.raises(ValueError, match=message):
            set_up(configuration, position)

    def test_position_is_kept(self, configuration: GameConfiguration) -> None:
        text = "e3d5 / f6 / e2 e8 / 8 9 / 2"
        assert set(parse_position(text).horizontal_walls) == set(set_up(configuration, text).position.horizontal_walls)

    def test_game_starts_with_centered_pawns(
        self, configuration: GameConfiguration, four_player_configuration: GameConfiguration
    ) -> None:
        assert format_position(Game(configuration).position) == "/ / e1 e9 / 10 10 / 1"
        assert format_position(Game(four_player_configuration).position) == "/ / c1 a3 c5 e3 / 3 3 3 3 / 1"


class TestEndOfGame:
    def test_reaching_the_goal_line_wins(self, configuration: GameConfiguration) -> None:
        game = set_up(configuration, "/ / a8 e5 / 10 10 / 1")
        game.play(parse_action("a9"))
        assert game.outcome == Outcome(OutcomeKind.Won, winner=0)
        assert game.outcome.is_over
        assert not game.legal_actions()
        with pytest.raises(IllegalActionError):
            game.play(parse_action("e4"))

    def test_third_occurrence_of_a_position_draws(self, configuration: GameConfiguration) -> None:
        game = Game(configuration)
        play(game, "e2 e8 e1 e9 e2 e8 e1")
        assert game.outcome.kind == OutcomeKind.Ongoing
        play(game, "e9")
        assert game.outcome == Outcome(OutcomeKind.DrawnByRepetition, winner=None)

    def test_move_limit_draws(self, configuration: GameConfiguration) -> None:
        game = Game(configuration.model_copy(update={"move_limit": 3}))
        play(game, "e2 e8 e3")
        assert game.outcome == Outcome(OutcomeKind.DrawnByMoveLimit, winner=None)

    def test_win_on_the_last_allowed_move_counts(self, configuration: GameConfiguration) -> None:
        game = Game(configuration.model_copy(update={"width": 3, "height": 3, "move_limit": 3}))
        play(game, "b2 a3 b3")
        assert game.outcome == Outcome(OutcomeKind.Won, winner=0)


class TestUndo:
    def test_undo_returns_to_the_previous_position(self, configuration: GameConfiguration) -> None:
        game = Game(configuration)
        start = game.position
        play(game, "e3h")
        assert game.moves_played == 1
        assert game.undo()
        assert game.position == start

    def test_undo_at_the_start_changes_nothing(self, configuration: GameConfiguration) -> None:
        assert not Game(configuration).undo()

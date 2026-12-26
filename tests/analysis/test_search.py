from __future__ import annotations

import pytest

from quoridor.analysis import Search
from quoridor.game import Game, GameConfiguration, WallPlacement
from quoridor.game.notation import parse_action, parse_position


@pytest.fixture(name="configuration")
def configuration_fixture() -> GameConfiguration:
    return GameConfiguration(
        width=9, height=9, walls_per_player=10, wall_length=2, players=2, repetition_limit=3, move_limit=200
    )


def test_analysis_lists_ranked_and_playable_lines(configuration: GameConfiguration) -> None:
    game = Game(configuration)
    search = Search.for_analysis(game)
    search.run(1500)
    lines = search.best_lines(count=5, longest=6)
    assert len(lines) == 5
    assert [line.share_of_attention for line in lines] == sorted(
        (line.share_of_attention for line in lines), reverse=True
    )
    for line in lines:
        replay = Game(configuration)
        for action in line.actions:
            replay.play(action)


def test_search_can_be_continued(configuration: GameConfiguration) -> None:
    search = Search.for_play(Game(configuration))
    search.run(100)
    search.run(50)
    assert search.simulations == 150


def test_play_takes_a_win(configuration: GameConfiguration) -> None:
    search = Search.for_play(Game.from_position(configuration, parse_position("/ / a8 e2 / 10 10 / 1")))
    search.run(200)
    assert search.best_action() == parse_action("a9")


def test_play_stops_a_loss_with_a_wall(configuration: GameConfiguration) -> None:
    search = Search.for_play(Game.from_position(configuration, parse_position("/ / a3 e2 / 10 0 / 1")))
    search.run(2000)
    assert isinstance(search.best_action(), WallPlacement)


def test_choosing_before_thinking_is_an_error(configuration: GameConfiguration) -> None:
    with pytest.raises(ValueError, match="must run"):
        Search.for_play(Game(configuration)).best_action()

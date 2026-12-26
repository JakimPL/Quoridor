from __future__ import annotations

from pathlib import Path

import pytest
from fastapi.testclient import TestClient
from pydantic import BaseModel

from quoridor.analysis import Strength
from quoridor.api import create_app
from quoridor.api.schemas import (
    ComputerMove,
    ComputerMoveRequest,
    GameRecord,
    GameView,
    HintRequest,
    HintView,
    OutcomeName,
    RefusalReason,
)


def post[Answer: BaseModel](client: TestClient, path: str, request: BaseModel, answer: type[Answer]) -> Answer:
    response = client.post(path, json=request.model_dump(mode="json"))
    assert response.status_code == 200, response.text
    return answer.model_validate_json(response.text)


def read_refusal(client: TestClient, path: str, request: BaseModel) -> str:
    response = client.post(path, json=request.model_dump(mode="json"))
    assert response.status_code == 422, response.text
    detail = response.json()["detail"]
    assert isinstance(detail, str), detail
    return detail


def view(client: TestClient, record: GameRecord) -> GameView:
    return post(client, "/api/games/view", record, GameView)


def test_view_describes_the_board(client: TestClient, record: GameRecord) -> None:
    game = view(client, record)
    assert game.position == "d4 / / e2 e8 / 9 10 / 2"
    assert game.walls == ["d4h"]
    assert game.side_to_move == 1
    assert [player.pawn for player in game.players] == ["e2", "e8"]
    assert [player.walls_left for player in game.players] == [9, 10]
    assert game.outcome.name == OutcomeName.ONGOING


def test_routes_lead_from_the_pawn_to_the_goal_line(client: TestClient, record: GameRecord) -> None:
    first, second = view(client, record).players
    assert (first.route[0], first.route[-1][1], len(first.route) - 1) == ("e2", "9", first.steps_to_goal)
    assert (second.route[0], second.route[-1][1], len(second.route) - 1) == ("e8", "1", second.steps_to_goal)


def test_every_wall_is_either_legal_or_refused_with_a_reason(client: TestClient, record: GameRecord) -> None:
    game = view(client, record)
    legal_walls = {move for move in game.legal_moves if move[-1] in "hv"}
    refused = {wall.wall: wall.reason for wall in game.refused_walls}
    assert len(legal_walls) + len(refused) == 128
    assert refused == {
        "c4h": RefusalReason.OVERLAPS,
        "d4h": RefusalReason.OVERLAPS,
        "e4h": RefusalReason.OVERLAPS,
        "d4v": RefusalReason.CROSSES,
    }


def test_wall_that_closes_a_route_names_the_player(client: TestClient, record: GameRecord) -> None:
    closed_corner = record.model_copy(update={"start": "a8 / / e1 a9 / 9 10 / 1", "moves": []})
    refused = {wall.wall: wall for wall in view(client, closed_corner).refused_walls}
    assert (refused["b8v"].reason, refused["b8v"].player) == (RefusalReason.CLOSES_ROUTE, 1)


def test_finished_game_names_the_winner(client: TestClient, record: GameRecord) -> None:
    game = view(client, record.model_copy(update={"start": "/ / a8 e5 / 10 10 / 1", "moves": ["a9"]}))
    assert (game.outcome.name, game.outcome.winner) == (OutcomeName.WON, 0)
    assert not game.legal_moves


@pytest.mark.parametrize("changes", [{"moves": ["e5"]}, {"moves": ["sideways"]}, {"start": "nowhere"}])
def test_impossible_games_are_reported(client: TestClient, record: GameRecord, changes: dict[str, object]) -> None:
    assert read_refusal(client, "/api/games/view", record.model_copy(update=changes))


@pytest.mark.parametrize("strength", list(Strength))
def test_computer_plays_a_legal_move(client: TestClient, record: GameRecord, strength: Strength) -> None:
    request = ComputerMoveRequest(game=record, strength=strength)
    answer = post(client, "/api/games/computer-move", request, ComputerMove)
    assert answer.move in view(client, record).legal_moves


def test_hint_lies_inside_its_area(client: TestClient, record: GameRecord) -> None:
    hint = post(client, "/api/games/hint", HintRequest(game=record), HintView)
    assert hint.move in view(client, record).legal_moves
    assert hint.move[:2] in hint.area
    assert len(hint.area) == 9


def test_computer_needs_a_game_in_progress(client: TestClient, record: GameRecord) -> None:
    finished = record.model_copy(update={"start": "/ / a8 e5 / 10 10 / 1", "moves": ["a9"]})
    assert "in progress" in read_refusal(client, "/api/games/hint", HintRequest(game=finished))


def test_computer_plays_with_two_players_only(client: TestClient, record: GameRecord) -> None:
    configuration = record.configuration.model_copy(update={"players": 4, "walls_per_player": 5})
    request = HintRequest(game=GameRecord(configuration=configuration, start=None, moves=[]))
    assert "2 players" in read_refusal(client, "/api/games/hint", request)


def test_page_can_read_the_available_settings(client: TestClient) -> None:
    assert client.get("/api/strengths").json() == [strength.value for strength in Strength]
    assert client.get("/api/configuration").json()["players"] == 2


def test_built_page_is_served(tmp_path: Path) -> None:
    (tmp_path / "index.html").write_text("<title>Quoridor</title>", encoding="utf-8")
    with TestClient(create_app(tmp_path)) as client:
        assert "Quoridor" in client.get("/").text
        assert client.get("/api/strengths").status_code == 200

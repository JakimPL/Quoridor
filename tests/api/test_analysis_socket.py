from __future__ import annotations

from fastapi.testclient import TestClient
from starlette.testclient import WebSocketTestSession

from quoridor.api.schemas import AnalysisFailure, AnalysisRequest, AnalysisUpdate, GameRecord


def ask(session: WebSocketTestSession, record: GameRecord, request: int) -> None:
    session.send_text(AnalysisRequest(request=request, game=record, lines=5, longest=6).model_dump_json())


def receive(session: WebSocketTestSession) -> AnalysisUpdate:
    return AnalysisUpdate.model_validate_json(session.receive_text())


def receive_until_final(session: WebSocketTestSession, request: int) -> list[AnalysisUpdate]:
    updates = [receive(session)]
    while not (updates[-1].is_final and updates[-1].request == request):
        updates.append(receive(session))
    return updates


def test_analysis_deepens_until_it_is_final(client: TestClient, record: GameRecord) -> None:
    with client.websocket_connect("/api/analysis") as session:
        ask(session, record, request=1)
        updates = receive_until_final(session, request=1)
    simulations = [update.simulations for update in updates]
    assert simulations == sorted(set(simulations))
    assert all(len(update.lines) == 5 for update in updates)
    assert all(abs(sum(update.chances) - 1) < 1e-6 for update in updates)


def test_new_request_replaces_the_running_one(client: TestClient, record: GameRecord) -> None:
    with client.websocket_connect("/api/analysis") as session:
        ask(session, record, request=1)
        assert receive(session).request == 1
        ask(session, record.model_copy(update={"moves": []}), request=2)
        updates = receive_until_final(session, request=2)
    assert not any(update.is_final for update in updates if update.request == 1)


def test_impossible_game_is_reported_and_the_connection_stays(client: TestClient, record: GameRecord) -> None:
    with client.websocket_connect("/api/analysis") as session:
        ask(session, record.model_copy(update={"moves": ["e5"]}), request=1)
        assert AnalysisFailure.model_validate_json(session.receive_text()).request == 1
        ask(session, record, request=2)
        assert receive(session).request == 2

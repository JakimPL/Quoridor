from __future__ import annotations

import asyncio
from collections.abc import AsyncIterator
from contextlib import suppress
from typing import Final

from fastapi import APIRouter, WebSocket, WebSocketDisconnect

from quoridor.analysis import Search
from quoridor.api.records import InvalidGameError, replay_for_search
from quoridor.api.schemas import AnalysisFailure, AnalysisRequest, AnalysisUpdate
from quoridor.api.views import view_analysis

FIRST_BATCH: Final = 1_000
LARGEST_BATCH: Final = 8_000
MOST_SIMULATIONS: Final = 60_000

router = APIRouter()


@router.websocket("/api/analysis")
async def analyze(socket: WebSocket) -> None:
    """Stream updates for the latest request until it is finished or replaced."""
    await socket.accept()
    running: asyncio.Task[None] | None = None
    with suppress(WebSocketDisconnect):
        async for message in socket.iter_text():
            await _cancel(running)
            request = AnalysisRequest.model_validate_json(message)
            running = asyncio.create_task(_answer(socket, request))
    await _cancel(running)


async def _cancel(task: asyncio.Task[None] | None) -> None:
    if task is not None:
        task.cancel()
        with suppress(asyncio.CancelledError, WebSocketDisconnect):
            await task


async def _answer(socket: WebSocket, request: AnalysisRequest) -> None:
    try:
        game = replay_for_search(request.game)
    except InvalidGameError as error:
        await socket.send_text(AnalysisFailure(request=request.request, error=str(error)).model_dump_json())
        return
    async for update in _updates(request, Search.for_analysis(game), game.side_to_move):
        await socket.send_text(update.model_dump_json())


async def _updates(request: AnalysisRequest, search: Search, side_to_move: int) -> AsyncIterator[AnalysisUpdate]:
    batch = FIRST_BATCH
    while search.simulations < MOST_SIMULATIONS:
        await asyncio.to_thread(search.run, min(batch, MOST_SIMULATIONS - search.simulations))
        lines = search.best_lines(request.lines, request.longest)
        is_final = search.simulations >= MOST_SIMULATIONS
        yield view_analysis(request.request, search, side_to_move, lines, is_final)
        batch = min(2 * batch, LARGEST_BATCH)

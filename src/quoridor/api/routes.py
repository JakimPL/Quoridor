from __future__ import annotations

import random

from fastapi import APIRouter

from quoridor.analysis import Opponent, Strength, find_hint
from quoridor.api.records import replay, replay_for_search
from quoridor.api.schemas import ComputerMove, ComputerMoveRequest, GameRecord, GameView, HintRequest, HintView
from quoridor.api.views import view_game, view_hint
from quoridor.game import STANDARD_CONFIGURATION, GameConfiguration
from quoridor.game.notation import format_action

router = APIRouter(prefix="/api")


@router.get("/configuration")
def read_standard_configuration() -> GameConfiguration:
    return STANDARD_CONFIGURATION


@router.get("/strengths")
def list_strengths() -> list[Strength]:
    return list(Strength)


@router.post("/games/view")
def read_game(record: GameRecord) -> GameView:
    return view_game(replay(record))


@router.post("/games/computer-move")
def choose_computer_move(request: ComputerMoveRequest) -> ComputerMove:
    opponent = Opponent(request.strength, random.Random())
    return ComputerMove(move=format_action(opponent.choose_action(replay_for_search(request.game))))


@router.post("/games/hint")
def give_hint(request: HintRequest) -> HintView:
    return view_hint(find_hint(replay_for_search(request.game)))

from __future__ import annotations

from enum import StrEnum

from pydantic import BaseModel, ConfigDict, Field

from quoridor.analysis import Strength
from quoridor.game import GameConfiguration


class Schema(BaseModel):
    model_config = ConfigDict(frozen=True, extra="forbid")


class GameRecord(Schema):
    """A game as the page keeps it: the setup, the starting position, and the moves in notation.

    Every request carries the whole game, so the page can step back and branch freely.
    """

    configuration: GameConfiguration
    start: str | None
    moves: list[str]


class OutcomeName(StrEnum):
    ONGOING = "ongoing"
    WON = "won"
    DRAWN_BY_REPETITION = "drawn_by_repetition"
    DRAWN_BY_MOVE_LIMIT = "drawn_by_move_limit"


class RefusalReason(StrEnum):
    NO_WALLS_LEFT = "no_walls_left"
    OVERLAPS = "overlaps"
    CROSSES = "crosses"
    CLOSES_ROUTE = "closes_route"


class OutcomeView(Schema):
    name: OutcomeName
    winner: int | None


class PlayerView(Schema):
    pawn: str
    walls_left: int
    steps_to_goal: int
    route: list[str]


class RefusedWall(Schema):
    """A wall the player to move may not place. The player is the one it would cut off, if any."""

    wall: str
    reason: RefusalReason
    player: int | None


class GameView(Schema):
    """Everything the page needs to draw one moment of a game."""

    position: str
    players: list[PlayerView]
    walls: list[str]
    side_to_move: int
    outcome: OutcomeView
    legal_moves: list[str]
    refused_walls: list[RefusedWall]


class ComputerMoveRequest(Schema):
    game: GameRecord
    strength: Strength


class ComputerMove(Schema):
    move: str


class HintRequest(Schema):
    game: GameRecord


class HintView(Schema):
    move: str
    area: list[str]


class AnalysisRequest(Schema):
    """Asks for a running analysis. A new request on the same connection replaces the last one."""

    request: int
    game: GameRecord
    lines: int = Field(ge=1, le=20)
    longest: int = Field(ge=1, le=40)


class LineView(Schema):
    moves: list[str]
    chance_to_win: float
    share_of_attention: float


class AnalysisUpdate(Schema):
    """The state of an analysis so far. Chances to win are listed per player."""

    request: int
    simulations: int
    chances: list[float]
    lines: list[LineView]
    is_final: bool


class AnalysisFailure(Schema):
    request: int
    error: str

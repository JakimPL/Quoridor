from __future__ import annotations

from typing import Annotated, Final, Self

from pydantic import BaseModel, ConfigDict, Field, model_validator

from quoridor._engine import Variant

SmallCount = Annotated[int, Field(ge=0, le=255)]
MoveCount = Annotated[int, Field(ge=0, le=65535)]


class GameConfiguration(BaseModel):
    """The settings that define one variant of the game.

    The engine checks how the settings fit together, so every instance describes a playable game.
    A limit set to `None` is switched off.
    """

    model_config = ConfigDict(frozen=True, extra="forbid")

    width: SmallCount
    height: SmallCount
    walls_per_player: SmallCount
    wall_length: SmallCount
    players: SmallCount
    repetition_limit: SmallCount | None
    move_limit: MoveCount | None

    @model_validator(mode="after")
    def check_with_engine(self) -> Self:
        self.create_variant()
        return self

    def create_variant(self) -> Variant:
        return Variant(
            width=self.width,
            height=self.height,
            walls_per_player=self.walls_per_player,
            wall_length=self.wall_length,
            players=self.players,
            repetition_limit=self.repetition_limit,
            move_limit=self.move_limit,
        )


STANDARD_CONFIGURATION: Final = GameConfiguration(
    width=9,
    height=9,
    walls_per_player=10,
    wall_length=2,
    players=2,
    repetition_limit=3,
    move_limit=200,
)
